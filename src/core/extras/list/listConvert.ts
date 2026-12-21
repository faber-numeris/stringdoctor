// Bidirectional list converter across lines, comma/whitespace lists, JSON, Go slices, SQL IN, and Python.
// Example: parseListItems("IN ('a', 'b')") -> ok(['a', 'b']); toGoSlice(['a', 'b']) -> '[]string{"a", "b"}'.
// Edge cases: handles empty input, O'Reilly SQL escaping, trailing commas, and 1-item Python tuples.
import { err, ok, type Result } from '../../result';
import { escapeBackslash, escapeSqlString, parseQuotedItems, type QuoteStyle } from './parseQuotedList';

const SINGLE_QUOTE_LANGS = new Set([
  'python',
  'sql',
  'javascript',
  'typescript',
  'javascriptreact',
  'typescriptreact',
  'ruby',
  'php',
  'lua',
  'shellscript',
]);

const GO_SLICE_RE = /^\[\]string\s*\{([\s\S]*)\}$/;
const SQL_IN_RE = /^IN\s*\(([\s\S]*)\)$/i;
const BRACKET_RE = /^\[([\s\S]*)\]$/;
const PAREN_RE = /^\(([\s\S]*)\)$/;

export function quoteForLanguage(languageId?: string): QuoteStyle {
  return languageId !== undefined && SINGLE_QUOTE_LANGS.has(languageId) ? "'" : '"';
}

function tryJsonArray(trimmed: string): readonly string[] | undefined {
  if (!trimmed.startsWith('[')) {return undefined;}
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) {return undefined;}
    return parsed.map((item) => (typeof item === 'string' ? item : JSON.stringify(item)));
  } catch {
    return undefined;
  }
}

function stripOptionalQuotes(token: string): string {
  const quote = token[0];
  if ((quote === '"' || quote === "'") && token.endsWith(quote) && token.length >= 2) {
    return token.slice(1, -1);
  }
  return token;
}

function parseDelimitedText(trimmed: string): readonly string[] {
  if (trimmed.includes('\n')) {
    return trimmed.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.length > 0);
  }
  if (trimmed.includes(',')) {
    return trimmed.split(',').map((part) => stripOptionalQuotes(part.trim())).filter((part) => part.length > 0);
  }
  return trimmed.split(/\s+/).filter((part) => part.length > 0);
}

function matchGroup(regex: RegExp, text: string): string | undefined {
  return regex.exec(text)?.[1];
}

function parseStructuredList(trimmed: string): Result<readonly string[]> | undefined {
  const goBody = matchGroup(GO_SLICE_RE, trimmed);
  if (goBody !== undefined) {return parseQuotedItems(goBody, 'backslash');}

  const sqlBody = matchGroup(SQL_IN_RE, trimmed);
  if (sqlBody !== undefined) {return parseQuotedItems(sqlBody, 'sql');}

  const jsonItems = tryJsonArray(trimmed);
  if (jsonItems !== undefined) {return ok(jsonItems);}

  const pythonBody = matchGroup(BRACKET_RE, trimmed) ?? matchGroup(PAREN_RE, trimmed);
  return pythonBody === undefined ? undefined : parseQuotedItems(pythonBody, 'backslash');
}

export function parseListItems(text: string): Result<readonly string[]> {
  const trimmed = text.trim();
  if (trimmed.length === 0) {return ok([]);}

  const structured = parseStructuredList(trimmed);
  if (structured !== undefined) {return structured;}
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {return err('Could not parse structured list literal');}
  return ok(parseDelimitedText(trimmed));
}

export function toJsonArray(items: readonly string[]): string {
  return JSON.stringify(items);
}

export function toGoSlice(items: readonly string[]): string {
  return `[]string{${items.map((item) => escapeBackslash(item, '"')).join(', ')}}`;
}

export function toSqlIn(items: readonly string[]): string {
  return `IN (${items.map(escapeSqlString).join(', ')})`;
}

export function toPythonList(items: readonly string[], quote: QuoteStyle = "'"): string {
  return `[${items.map((item) => escapeBackslash(item, quote)).join(', ')}]`;
}

export function toPythonTuple(items: readonly string[], quote: QuoteStyle = "'"): string {
  if (items.length === 1) {return `(${escapeBackslash(items[0] ?? '', quote)},)`;}
  return `(${items.map((item) => escapeBackslash(item, quote)).join(', ')})`;
}

export function toCommaJoined(items: readonly string[]): string {
  return items.join(', ');
}

export function toLines(items: readonly string[]): string {
  return items.join('\n');
}
