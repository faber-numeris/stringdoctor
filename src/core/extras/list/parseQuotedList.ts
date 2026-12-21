// Tiny scanner for quoted item lists (Go slices, SQL IN clauses, Python lists/tuples).
// Example: parseQuotedItems("'a', 'O''Reilly'", 'sql') -> ok(['a', "O'Reilly"]).
// Edge cases: supports trailing commas, backslash escapes, and doubled SQL quotes.
import { err, ok, type Result } from '../../result';

export type QuoteStyle = "'" | '"';
export type EscapeMode = 'backslash' | 'sql';

const BACKSLASH_ESCAPES: Readonly<Record<string, string>> = {
  n: '\n',
  r: '\r',
  t: '\t',
  '\\': '\\',
  "'": "'",
  '"': '"',
};

interface TokenStep {
  readonly value: string;
  readonly nextIndex: number;
}

function skipWhitespace(text: string, start: number): number {
  let index = start;
  while (index < text.length && /\s/.test(text[index] ?? '')) {index += 1;}
  return index;
}

function readSqlQuoted(text: string, openIndex: number): Result<TokenStep> {
  if (text[openIndex] !== "'") {return err('SQL IN() items must be single-quoted strings');}
  let out = '';
  let index = openIndex + 1;
  while (index < text.length) {
    const ch = text[index] ?? '';
    if (ch === "'" && text[index + 1] === "'") {
      out += "'";
      index += 2;
      continue;
    }
    if (ch === "'") {return ok({ value: out, nextIndex: index + 1 });}
    out += ch;
    index += 1;
  }
  return err('Unterminated SQL string literal');
}

function readBackslashQuoted(text: string, openIndex: number): Result<TokenStep> {
  const quote = text.charAt(openIndex);
  if (quote !== "'" && quote !== '"') {return err(`Expected quoted string at offset ${String(openIndex)}`);}
  let out = '';
  for (let index = openIndex + 1; index < text.length; index += 1) {
    const ch = text.charAt(index);
    if (ch === quote) {return ok({ value: out, nextIndex: index + 1 });}
    if (ch === '\\' && index + 1 < text.length) {
      index += 1;
      const next = text.charAt(index);
      out += BACKSLASH_ESCAPES[next] ?? next;
      continue;
    }
    out += ch;
  }
  return err('Unterminated quoted string literal');
}

export function parseQuotedItems(body: string, mode: EscapeMode): Result<readonly string[]> {
  const items: string[] = [];
  let index = skipWhitespace(body, 0);
  while (index < body.length) {
    const step = mode === 'sql' ? readSqlQuoted(body, index) : readBackslashQuoted(body, index);
    if (!step.ok) {return step;}
    items.push(step.value.value);
    index = skipWhitespace(body, step.value.nextIndex);
    if (index >= body.length) {break;}
    if (body[index] !== ',') {return err(`Expected ',' at offset ${String(index)}`);}
    index = skipWhitespace(body, index + 1);
  }
  return ok(items);
}

export function escapeBackslash(value: string, quote: QuoteStyle): string {
  const escaped = value
    .replaceAll('\\', '\\\\')
    .replaceAll('\n', '\\n')
    .replaceAll('\r', '\\r')
    .replaceAll('\t', '\\t')
    .replaceAll(quote, `\\${quote}`);
  return `${quote}${escaped}${quote}`;
}

export function escapeSqlString(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}
