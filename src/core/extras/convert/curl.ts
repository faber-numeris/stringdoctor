// Converts cURL commands <-> JavaScript fetch() calls and cURL -> Go net/http snippets.
// Example: toggleCurlFetch("curl -X POST https://api.test/v1 -H 'Content-Type: application/json' -d '{\"a\":1}'") -> fetch(...).
import { encodeBase64 } from '../../encode/codecs';
import { err, ok, type Result } from '../../result';

interface HttpRequest {
  readonly method: string;
  readonly url: string;
  readonly headers: readonly (readonly [string, string])[];
  readonly body: string | undefined;
}

interface ShellState {
  readonly tokens: string[];
  current: string;
  quote: '' | "'" | '"';
  hasToken: boolean;
}

interface CurlDraft {
  method: string;
  url: string;
  body: string | undefined;
  forceGet: boolean;
  readonly headers: (readonly [string, string])[];
}

const JSON_INDENT = 2;
const DATA_FLAGS = new Set(['-d', '--data', '--data-raw', '--data-binary', '--data-urlencode']);

function flushShellToken(state: ShellState): void {
  if (state.hasToken) {state.tokens.push(state.current);}
  state.current = '';
  state.hasToken = false;
}

function stepQuoteToggle(ch: string, state: ShellState): void {
  if (state.quote === '') {
    state.quote = ch as "'" | '"';
    state.hasToken = true;
  } else if (state.quote === ch) {state.quote = '';}
  else {state.current += ch;}
}

function stepSingleQuote(ch: string, state: ShellState): void {
  if (ch === "'") {state.quote = '';}
  else {state.current += ch;}
}

function stepShellChar(cleaned: string, index: number, state: ShellState): number {
  const ch = cleaned.charAt(index);
  if (state.quote === "'") {
    stepSingleQuote(ch, state);
    return index;
  }
  if (ch === '\\' && state.quote !== '') {
    state.current += cleaned.charAt(index + 1);
    return index + 1;
  }
  if (ch === "'" || ch === '"') {stepQuoteToggle(ch, state);}
  else if (state.quote === '' && /\s/u.test(ch)) {flushShellToken(state);}
  else {
    state.current += ch;
    state.hasToken = true;
  }
  return index;
}

function tokenizeShell(command: string): string[] {
  const cleaned = command.replace(/\\\r?\n/gu, ' ');
  const state: ShellState = { tokens: [], current: '', quote: '', hasToken: false };
  for (let i = 0; i < cleaned.length; i += 1) {i = stepShellChar(cleaned, i, state);}
  flushShellToken(state);
  return state.tokens;
}

function parseHeader(raw: string): readonly [string, string] | undefined {
  const colon = raw.indexOf(':');
  return colon === -1 ? undefined : [raw.slice(0, colon).trim(), raw.slice(colon + 1).trim()];
}

type FlagHandler = (draft: CurlDraft, value: string) => void;

const VALUE_FLAGS = new Map<string, FlagHandler>([
  ['-X', (draft, value) => { draft.method = value.toUpperCase(); }],
  ['--request', (draft, value) => { draft.method = value.toUpperCase(); }],
  ['-H', (draft, value) => {
    const parsed = parseHeader(value);
    if (parsed !== undefined) {draft.headers.push(parsed);}
  }],
  ['--header', (draft, value) => {
    const parsed = parseHeader(value);
    if (parsed !== undefined) {draft.headers.push(parsed);}
  }],
  ['-u', (draft, value) => { draft.headers.push(['Authorization', `Basic ${encodeBase64(value)}`]); }],
  ['--user', (draft, value) => { draft.headers.push(['Authorization', `Basic ${encodeBase64(value)}`]); }],
  ['--url', (draft, value) => { draft.url = value; }],
]);

function resolveFlagHandler(arg: string): FlagHandler | undefined {
  const mapped = VALUE_FLAGS.get(arg);
  if (mapped !== undefined) {return mapped;}
  return DATA_FLAGS.has(arg) ? (draft, value) => { draft.body = value; } : undefined;
}

function consumeCurlArg(args: readonly string[], index: number, draft: CurlDraft): number {
  const arg = args[index] ?? '';
  const next = args[index + 1];
  const handler = resolveFlagHandler(arg);
  if (handler !== undefined && next !== undefined) {
    handler(draft, next);
    return index + 1;
  }
  if (arg === '-G' || arg === '--get') {draft.forceGet = true;}
  else if (!arg.startsWith('-') && draft.url === '') {draft.url = arg;}
  return index;
}

function parseCurl(text: string): Result<HttpRequest> {
  const args = tokenizeShell(text.trim());
  if (args[0] !== 'curl') {return err('Expected a curl command');}
  const draft: CurlDraft = { method: '', url: '', body: undefined, forceGet: false, headers: [] };
  for (let i = 1; i < args.length; i += 1) {i = consumeCurlArg(args, i, draft);}
  if (draft.url === '') {return err('Could not find URL in curl command');}
  const finalMethod = draft.forceGet ? 'GET' : draft.method || (draft.body !== undefined ? 'POST' : 'GET');
  return ok({ method: finalMethod, url: draft.url, headers: draft.headers, body: draft.body });
}

function formatFetch(req: HttpRequest): string {
  const opts: Record<string, unknown> = {};
  if (req.method !== 'GET' || req.headers.length > 0 || req.body !== undefined) {opts['method'] = req.method;}
  if (req.headers.length > 0) {opts['headers'] = Object.fromEntries(req.headers);}
  if (req.body !== undefined) {opts['body'] = req.body;}
  if (Object.keys(opts).length === 0) {return `fetch(${JSON.stringify(req.url)});`;}
  return `fetch(${JSON.stringify(req.url)}, ${JSON.stringify(opts, null, JSON_INDENT)});`;
}

function shellQuote(text: string): string {
  return `'${text.replaceAll("'", "'\\''")}'`;
}

function parseFetchOptions(rawOpts: string | undefined): Result<Record<string, unknown>> {
  if (rawOpts === undefined) {return ok({});}
  try {
    return ok(JSON.parse(rawOpts) as Record<string, unknown>);
  } catch {
    return err('fetch() options must be valid JSON');
  }
}

function extractFetchBody(rawBody: unknown): string | undefined {
  if (rawBody === undefined) {return undefined;}
  return typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody);
}

function parseFetch(text: string): Result<HttpRequest> {
  const match = /fetch\(\s*(['"`])([^'"`]+)\1(?:\s*,\s*(\{[\s\S]*\}))?\s*\)\s*;?$/u.exec(text.trim());
  const url = match?.[2];
  if (match === null || url === undefined) {return err('Could not parse fetch(...) call');}
  const parsedOpts = parseFetchOptions(match[3]);
  if (!parsedOpts.ok) {return parsedOpts;}
  const opts = parsedOpts.value;
  const method = typeof opts['method'] === 'string' ? opts['method'].toUpperCase() : 'GET';
  const rawHeaders = typeof opts['headers'] === 'object' && opts['headers'] !== null ? (opts['headers'] as Record<string, unknown>) : {};
  const headers = Object.entries(rawHeaders).map(([k, v]) => [k, String(v)] as const);
  return ok({ method, url, headers, body: extractFetchBody(opts['body']) });
}

function formatCurl(req: HttpRequest): string {
  const parts = ['curl'];
  if (req.method !== 'GET') {parts.push(`-X ${req.method}`);}
  parts.push(shellQuote(req.url));
  for (const [key, val] of req.headers) {parts.push(`-H ${shellQuote(`${key}: ${val}`)}`);}
  if (req.body !== undefined) {parts.push(`-d ${shellQuote(req.body)}`);}
  return parts.join(' \\\n  ');
}

export function toggleCurlFetch(text: string): Result<string> {
  const trimmed = text.trim();
  if (/^\s*curl\b/u.test(trimmed)) {
    const parsed = parseCurl(trimmed);
    return parsed.ok ? ok(formatFetch(parsed.value)) : parsed;
  }
  const parsed = parseFetch(trimmed);
  return parsed.ok ? ok(formatCurl(parsed.value)) : parsed;
}

export function curlToGoHttp(text: string): Result<string> {
  const parsed = parseCurl(text);
  if (!parsed.ok) {return parsed;}
  const req = parsed.value;
  const imports = req.body === undefined ? ['"net/http"'] : ['"net/http"', '"strings"'];
  const bodyExpr = req.body === undefined ? 'nil' : `strings.NewReader(${JSON.stringify(req.body)})`;
  const lines = [
    `import (\n\t${imports.join('\n\t')}\n)`,
    '',
    `req, err := http.NewRequest(${JSON.stringify(req.method)}, ${JSON.stringify(req.url)}, ${bodyExpr})`,
    'if err != nil {\n\tpanic(err)\n}',
    ...req.headers.map(([k, v]) => `req.Header.Set(${JSON.stringify(k)}, ${JSON.stringify(v)})`),
    'resp, err := http.DefaultClient.Do(req)',
    'if err != nil {\n\tpanic(err)\n}',
    'defer resp.Body.Close()',
  ];
  return ok(lines.join('\n'));
}
