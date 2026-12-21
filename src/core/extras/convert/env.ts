// Converts .env files <-> JSON and .env -> Kubernetes ConfigMap / Secret YAML.
// Example: envToK8sSecret('API_KEY=abc', 'app-secret') -> Secret YAML with Base64-encoded data.
import { encodeBase64 } from '../../encode/codecs';
import { err, ok, type Result } from '../../result';

const JSON_INDENT = 2;
const ENV_LINE = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/u;

interface EnvEntry {
  readonly key: string;
  readonly value: string;
}

function unquoteEnvValue(raw: string): string {
  const trimmed = raw.trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    const inner = trimmed.slice(1, -1);
    return trimmed.startsWith('"') ? inner.replaceAll('\\n', '\n').replaceAll('\\"', '"') : inner;
  }
  const commentIdx = trimmed.indexOf(' #');
  return commentIdx === -1 ? trimmed : trimmed.slice(0, commentIdx).trim();
}

function parseEnv(text: string): Result<readonly EnvEntry[]> {
  const entries: EnvEntry[] = [];
  for (const line of text.split(/\r?\n/u)) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) {continue;}
    const match = ENV_LINE.exec(trimmed);
    if (match === null || match[1] === undefined) {return err(`Invalid .env line: ${trimmed}`);}
    entries.push({ key: match[1], value: unquoteEnvValue(match[2] ?? '') });
  }
  if (entries.length === 0) {return err('No environment variables found');}
  return ok(entries);
}

function formatEnvValue(value: string): string {
  return /[\s#"']/u.test(value) ? JSON.stringify(value) : value;
}

function jsonToEnv(text: string): Result<string> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return err(error instanceof Error ? error.message : 'Invalid JSON');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {return err('Expected a JSON object');}
  const lines = Object.entries(parsed).map(([k, v]) => {
    const str = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v as string | number | boolean);
    return `${k}=${formatEnvValue(str)}`;
  });
  return ok(lines.join('\n'));
}

export function toggleEnvJson(text: string): Result<string> {
  const trimmed = text.trim();
  if (trimmed === '') {return err('Input is empty');}
  if (trimmed.startsWith('{')) {return jsonToEnv(trimmed);}
  const entries = parseEnv(text);
  if (!entries.ok) {return entries;}
  return ok(JSON.stringify(Object.fromEntries(entries.value.map((e) => [e.key, e.value])), null, JSON_INDENT));
}

function sanitizeK8sName(name: string): string {
  const cleaned = name.toLowerCase().replace(/[^a-z0-9-]+/gu, '-').replace(/^-+|-+$/gu, '');
  return cleaned || 'app-env';
}

function formatYamlValue(value: string): string {
  return JSON.stringify(value);
}

export function envToK8sConfigMap(text: string, name = 'app-config'): Result<string> {
  const entries = parseEnv(text);
  if (!entries.ok) {return entries;}
  const data = entries.value.map((e) => `  ${e.key}: ${formatYamlValue(e.value)}`);
  return ok(['apiVersion: v1', 'kind: ConfigMap', 'metadata:', `  name: ${sanitizeK8sName(name)}`, 'data:', ...data].join('\n'));
}

export function envToK8sSecret(text: string, name = 'app-secret'): Result<string> {
  const entries = parseEnv(text);
  if (!entries.ok) {return entries;}
  const data = entries.value.map((e) => `  ${e.key}: ${encodeBase64(e.value)}`);
  return ok(['apiVersion: v1', 'kind: Secret', 'metadata:', `  name: ${sanitizeK8sName(name)}`, 'type: Opaque', 'data:', ...data].join('\n'));
}
