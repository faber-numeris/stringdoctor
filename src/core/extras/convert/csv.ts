// Hand-written RFC 4180 CSV <-> JSON array converter (lossless strings preserve leading zeros).
// Example: toggleJsonCsv('name,age\nAlice,30') -> '[\n  {\n    "name": "Alice",\n    "age": "30"\n  }\n]'.
import { err, ok, type Result } from '../../result';

const JSON_INDENT = 2;

interface CsvState {
  readonly rows: string[][];
  cell: string;
  inQuotes: boolean;
}

function advanceQuoted(text: string, index: number, state: CsvState): number {
  const ch = text.charAt(index);
  if (ch === '"' && text.charAt(index + 1) === '"') {
    state.cell += '"';
    return index + 1;
  }
  if (ch === '"') {state.inQuotes = false;}
  else {state.cell += ch;}
  return index;
}

function finishCsvRow(text: string, index: number, state: CsvState): number {
  state.rows.at(-1)?.push(state.cell);
  state.rows.push([]);
  state.cell = '';
  return text.charAt(index) === '\r' && text.charAt(index + 1) === '\n' ? index + 1 : index;
}

function advanceUnquoted(text: string, index: number, state: CsvState): number {
  const ch = text.charAt(index);
  if (ch === '"') {
    state.inQuotes = true;
    return index;
  }
  if (ch === ',') {
    state.rows.at(-1)?.push(state.cell);
    state.cell = '';
    return index;
  }
  if (ch === '\n' || ch === '\r') {return finishCsvRow(text, index, state);}
  state.cell += ch;
  return index;
}

function parseCsvRows(text: string): string[][] {
  const state: CsvState = { rows: [[]], cell: '', inQuotes: false };
  for (let i = 0; i < text.length; i += 1) {
    i = state.inQuotes ? advanceQuoted(text, i, state) : advanceUnquoted(text, i, state);
  }
  state.rows.at(-1)?.push(state.cell);
  return state.rows.filter((row) => !(row.length === 1 && row[0] === ''));
}

function csvToJson(text: string): Result<string> {
  const rows = parseCsvRows(text);
  const headers = rows[0];
  if (headers === undefined || headers.length === 0) {return err('CSV must contain a header row');}
  const objects = rows.slice(1).map((row) => Object.fromEntries(headers.map((header, idx) => [header, row[idx] ?? ''])));
  return ok(JSON.stringify(objects, null, JSON_INDENT));
}

function formatCsvCell(raw: unknown): string {
  if (raw === null || raw === undefined) {return '';}
  const text = typeof raw === 'string' ? raw : typeof raw === 'number' || typeof raw === 'boolean' ? String(raw) : JSON.stringify(raw);
  return /[",\n\r]/u.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function collectHeaders(items: readonly Record<string, unknown>[]): string[] {
  const headers: string[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    for (const key of Object.keys(item)) {
      if (!seen.has(key)) {
        seen.add(key);
        headers.push(key);
      }
    }
  }
  return headers;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function jsonToCsv(text: string): Result<string> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return err(error instanceof Error ? error.message : 'Invalid JSON');
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {return err('Expected a non-empty JSON array of objects');}
  if (!parsed.every(isPlainRecord)) {return err('Every array element must be an object');}
  const headers = collectHeaders(parsed);
  const lines = [
    headers.map(formatCsvCell).join(','),
    ...parsed.map((item) => headers.map((h) => formatCsvCell(item[h])).join(',')),
  ];
  return ok(lines.join('\n'));
}

export function toggleJsonCsv(text: string): Result<string> {
  const trimmed = text.trim();
  if (trimmed === '') {return err('Input is empty');}
  return trimmed.startsWith('[') || trimmed.startsWith('{') ? jsonToCsv(trimmed) : csvToJson(text);
}
