// JSON <-> YAML with automatic direction detection and line/column errors.
// Example: toggleJsonYaml('{"a":[1,2]}') -> 'a:\n  - 1\n  - 2\n'; the reverse gives pretty JSON.
// Edge cases: big integers survive (BigInt), text starting with { or [ is treated as JSON.
import { parse, stringify, YAMLParseError } from 'yaml';
import { parseJson, type JsonValue } from '../json/ast';
import { printJson } from '../json/print';
import { err, ok, type Result } from '../result';

const JSON_INDENT = '  ';

function scalarToJsonValue(value: unknown): JsonValue | undefined {
  if (value === null || value === undefined) {return { kind: 'null' };}
  if (typeof value === 'boolean') {return { kind: 'boolean', raw: String(value) };}
  if (typeof value === 'number') {return { kind: 'number', raw: Number.isFinite(value) ? String(value) : 'null' };}
  if (typeof value === 'bigint') {return { kind: 'number', raw: value.toString() };}
  return typeof value === 'string' ? { kind: 'string', raw: JSON.stringify(value) } : undefined;
}

function toJsonValue(value: unknown): JsonValue {
  const scalar = scalarToJsonValue(value);
  if (scalar !== undefined) {return scalar;}
  if (Array.isArray(value)) {return { kind: 'array', items: value.map(toJsonValue) };}
  return objectToJsonValue(value as Record<string, unknown>);
}

function objectToJsonValue(record: Record<string, unknown>): JsonValue {
  const entries = Object.entries(record).map(([key, value]) => ({
    key,
    rawKey: JSON.stringify(key),
    value: toJsonValue(value),
  }));
  return { kind: 'object', entries };
}

function describeYamlError(error: unknown): string {
  if (!(error instanceof YAMLParseError)) {return 'Invalid YAML';}
  const position = error.linePos?.[0];
  const where = position === undefined ? '' : ` at line ${String(position.line)}, column ${String(position.col)}`;
  return `${error.message.split('\n')[0] ?? 'Invalid YAML'}${where}`;
}

function yamlToJson(text: string): Result<string> {
  try {
    const value: unknown = parse(text, { intAsBigInt: true });
    return ok(printJson(toJsonValue(value), JSON_INDENT));
  } catch (error) {
    return err(describeYamlError(error));
  }
}

function jsonToYaml(text: string): Result<string> {
  const checked = parseJson(text);
  if (!checked.ok) {return checked;}
  try {
    return ok(stringify(parse(text, { intAsBigInt: true })));
  } catch (error) {
    return err(describeYamlError(error));
  }
}

export function toggleJsonYaml(text: string): Result<string> {
  const looksLikeJson = /^\s*[{[]/u.test(text);
  return looksLikeJson ? jsonToYaml(text) : yamlToJson(text);
}
