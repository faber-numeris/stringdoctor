// URL query string <-> JSON object converter (repeated keys become JSON arrays).
// Example: toggleQueryJson('a=1&tag=x&tag=y') -> '{\n  "a": "1",\n  "tag": [\n    "x",\n    "y"\n  ]\n}'.
import { err, ok, type Result } from '../../result';

const JSON_INDENT = 2;

function addParam(target: Record<string, string | string[]>, key: string, value: string): void {
  const existing = target[key];
  if (existing === undefined) {target[key] = value;}
  else if (Array.isArray(existing)) {existing.push(value);}
  else {target[key] = [existing, value];}
}

function queryToJson(text: string): Result<string> {
  const stripped = text.trim().replace(/^\?/u, '');
  if (stripped === '') {return ok('{}');}
  const record: Record<string, string | string[]> = {};
  try {
    for (const pair of stripped.split('&')) {
      if (pair === '') {continue;}
      const eq = pair.indexOf('=');
      const rawKey = eq === -1 ? pair : pair.slice(0, eq);
      const rawVal = eq === -1 ? '' : pair.slice(eq + 1);
      addParam(record, decodeURIComponent(rawKey.replaceAll('+', ' ')), decodeURIComponent(rawVal.replaceAll('+', ' ')));
    }
    return ok(JSON.stringify(record, null, JSON_INDENT));
  } catch {
    return err('Invalid percent-encoding in query string');
  }
}

function appendJsonField(pairs: string[], key: string, val: unknown): void {
  const items = Array.isArray(val) ? val : [val];
  for (const item of items) {
    if (item === undefined || item === null) {continue;}
    const str = typeof item === 'object' ? JSON.stringify(item) : String(item as string | number | boolean);
    pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(str)}`);
  }
}

function jsonToQuery(text: string): Result<string> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return err(error instanceof Error ? error.message : 'Invalid JSON');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {return err('Expected a JSON object');}
  const pairs: string[] = [];
  for (const [key, val] of Object.entries(parsed)) {appendJsonField(pairs, key, val);}
  return ok(pairs.join('&'));
}

export function toggleQueryJson(text: string): Result<string> {
  const trimmed = text.trim();
  if (trimmed === '') {return err('Input is empty');}
  return trimmed.startsWith('{') ? jsonToQuery(trimmed) : queryToJson(trimmed);
}
