// JSON <-> TOML bidirectional converter backed by smol-toml (lazy-loaded chunk).
// Example: toggleJsonToml('{"port":8080}') -> 'port = 8080\n'; the reverse returns pretty JSON.
import { parse, stringify } from 'smol-toml';
import { err, ok, type Result } from '../../result';

const JSON_INDENT = 2;

function jsonToToml(trimmed: string): Result<string> {
  const parsed: unknown = JSON.parse(trimmed);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return err('TOML root must be a JSON object');
  }
  return ok(stringify(parsed));
}

export function toggleJsonToml(text: string): Result<string> {
  const trimmed = text.trim();
  if (trimmed === '') {return err('Input is empty');}
  const looksLikeJson = trimmed.startsWith('{') || trimmed.startsWith('[');
  try {
    return looksLikeJson ? jsonToToml(trimmed) : ok(JSON.stringify(parse(trimmed), null, JSON_INDENT));
  } catch (error) {
    return err(error instanceof Error ? error.message : 'Invalid JSON or TOML');
  }
}
