// Lossless JSON AST: numbers and strings keep their source text so huge numbers and escapes survive.
// Example: parseJson('{"a": 12345678901234567890}') -> object whose number raw is '12345678901234567890'.
// Edge cases: errors carry line/column; duplicate keys are preserved; depth is limited to avoid stack overflow.
import { err, ok, type Result } from '../result';

export type JsonValue =
  | { readonly kind: 'null' }
  | { readonly kind: 'boolean'; readonly raw: string }
  | { readonly kind: 'number'; readonly raw: string }
  | { readonly kind: 'string'; readonly raw: string }
  | { readonly kind: 'array'; readonly items: readonly JsonValue[] }
  | { readonly kind: 'object'; readonly entries: readonly JsonEntry[] };

interface JsonEntry {
  readonly key: string;
  readonly rawKey: string;
  readonly value: JsonValue;
}

const MAX_DEPTH = 512; // deep enough for real documents, shallow enough to never overflow the stack
const NUMBER_PATTERN = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
// Rejects raw newline/tab/CR inside strings, the control characters people actually paste by accident.
const STRING_PATTERN = /"(?:[^"\\\n\r\t]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"/y;
const LITERALS = ['true', 'false', 'null'] as const;

interface Cursor {
  readonly text: string;
  position: number;
}

function describePosition(text: string, position: number): string {
  const before = text.slice(0, position).split('\n');
  return `line ${String(before.length)}, column ${String((before.at(-1)?.length ?? 0) + 1)}`;
}

function fail(cursor: Cursor, message: string): Result<never> {
  return err(`${message} at ${describePosition(cursor.text, cursor.position)}`);
}

function skipWhitespace(cursor: Cursor): void {
  while (/\s/u.test(cursor.text.charAt(cursor.position))) {cursor.position += 1;}
}

function matchSticky(cursor: Cursor, pattern: RegExp): string | undefined {
  pattern.lastIndex = cursor.position;
  const match = pattern.exec(cursor.text);
  if (match === null) {return undefined;}
  cursor.position += match[0].length;
  return match[0];
}

function parseScalar(cursor: Cursor): Result<JsonValue> {
  const string = matchSticky(cursor, STRING_PATTERN);
  if (string !== undefined) {return ok({ kind: 'string', raw: string });}
  const number = matchSticky(cursor, NUMBER_PATTERN);
  if (number !== undefined) {return ok({ kind: 'number', raw: number });}
  const literal = LITERALS.find((word) => cursor.text.startsWith(word, cursor.position));
  if (literal === undefined) {return fail(cursor, 'Unexpected token');}
  cursor.position += literal.length;
  return ok(literal === 'null' ? { kind: 'null' } : { kind: 'boolean', raw: literal });
}

function parseValue(cursor: Cursor, depth: number): Result<JsonValue> {
  skipWhitespace(cursor);
  if (depth > MAX_DEPTH) {return fail(cursor, 'Nesting too deep');}
  const char = cursor.text.charAt(cursor.position);
  if (char === '[') {return parseArray(cursor, depth);}
  if (char === '{') {return parseObject(cursor, depth);}
  return parseScalar(cursor);
}

function parseSequence<T>(cursor: Cursor, close: string, parseItem: () => Result<T>): Result<readonly T[]> {
  const items: T[] = [];
  skipWhitespace(cursor);
  if (cursor.text.charAt(cursor.position) === close) {
    cursor.position += 1;
    return ok(items);
  }
  for (;;) {
    const item = parseItem();
    if (!item.ok) {return item;}
    items.push(item.value);
    skipWhitespace(cursor);
    const separator = cursor.text.charAt(cursor.position);
    if (separator !== ',' && separator !== close) {return fail(cursor, `Expected ',' or '${close}'`);}
    cursor.position += 1;
    if (separator === close) {return ok(items);}
  }
}

function parseArray(cursor: Cursor, depth: number): Result<JsonValue> {
  cursor.position += 1;
  const items = parseSequence(cursor, ']', () => parseValue(cursor, depth + 1));
  return items.ok ? ok({ kind: 'array', items: items.value }) : items;
}

function parseEntry(cursor: Cursor, depth: number): Result<JsonEntry> {
  skipWhitespace(cursor);
  const rawKey = matchSticky(cursor, STRING_PATTERN);
  if (rawKey === undefined) {return fail(cursor, 'Expected a string key');}
  skipWhitespace(cursor);
  if (cursor.text.charAt(cursor.position) !== ':') {return fail(cursor, "Expected ':'");}
  cursor.position += 1;
  const value = parseValue(cursor, depth + 1);
  return value.ok ? ok({ key: JSON.parse(rawKey) as string, rawKey, value: value.value }) : value;
}

function parseObject(cursor: Cursor, depth: number): Result<JsonValue> {
  cursor.position += 1;
  const entries = parseSequence(cursor, '}', () => parseEntry(cursor, depth));
  return entries.ok ? ok({ kind: 'object', entries: entries.value }) : entries;
}

export function parseJson(text: string): Result<JsonValue> {
  const cursor: Cursor = { text, position: 0 };
  const value = parseValue(cursor, 0);
  if (!value.ok) {return value;}
  skipWhitespace(cursor);
  return cursor.position === text.length ? value : fail(cursor, 'Unexpected trailing content');
}
