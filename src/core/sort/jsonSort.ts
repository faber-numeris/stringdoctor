// Recursively sorts JSON object keys; array order is kept. Numbers/strings stay byte-identical.
// Example: sortJson('{"b":1,"a":{"d":1,"c":2}}', opts) -> keys ordered a, then c before d, then b.
// Edge cases: indent is kept from the source (tab or N spaces), compact input stays compact.
import { parseJson, type JsonValue } from '../json/ast';
import { printJson } from '../json/print';
import { ok, type Result } from '../result';
import type { Comparator } from './comparators';
import { sortBy } from './sortBy';

export function detectIndentUnit(text: string, fallback: string): string {
  if (!text.includes('\n')) return '';
  const indented = /\n([ \t]+)\S/u.exec(text)?.[1];
  if (indented === undefined) return fallback;
  return indented.startsWith('\t') ? '\t' : indented;
}

export function sortJsonValue(value: JsonValue, compare: Comparator): JsonValue {
  if (value.kind === 'array') {
    return { kind: 'array', items: value.items.map((item) => sortJsonValue(item, compare)) };
  }
  if (value.kind !== 'object') return value;
  const entries = value.entries.map((entry) => ({ ...entry, value: sortJsonValue(entry.value, compare) }));
  return { kind: 'object', entries: sortBy(entries, (entry) => entry.key, compare) };
}

export function sortJsonText(text: string, compare: Comparator, fallbackIndent: string): Result<string> {
  const parsed = parseJson(text);
  if (!parsed.ok) return parsed;
  const unit = detectIndentUnit(text, fallbackIndent);
  return ok(printJson(sortJsonValue(parsed.value, compare), unit));
}
