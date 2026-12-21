// Converts JSON to idiomatic Go structs with initialisms, time.Time, json tags and pointer optionals.
// Example: '{"user_id":1,"created_at":"2026-01-01T00:00:00Z"}' -> type Root struct with UserID int64 & time.Time.
import { ok, type Result } from '../../result';
import { tokenize } from '../../text/tokenizer';
import { inferJsonShape, type JsonShape, type ObjectField, unwrapNullable } from './jsonShape';

export interface GoStructOptions {
  readonly omitempty: boolean;
  readonly pointersForOptional: boolean;
  readonly rootName: string;
}

const DEFAULT_OPTIONS: GoStructOptions = { omitempty: true, pointersForOptional: true, rootName: 'Root' };

const GO_INITIALISMS = new Set([
  'ACL', 'API', 'ASCII', 'CPU', 'CSS', 'DNS', 'EOF', 'GID', 'GUID', 'HTML', 'HTTP', 'HTTPS',
  'ID', 'IP', 'JSON', 'LHS', 'QPS', 'RAM', 'RHS', 'RPC', 'SLA', 'SMTP', 'SQL', 'SSH',
  'TCP', 'TLS', 'TTL', 'UDP', 'UI', 'UID', 'URI', 'URL', 'UTF8', 'UUID', 'VM', 'XML', 'YAML',
]);

function toGoIdentifier(raw: string, fallback: string): string {
  const words = tokenize(raw).words.map((word) => {
    const upper = word.toUpperCase();
    if (GO_INITIALISMS.has(upper)) {return upper;}
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  });
  const joined = words.join('').replace(/[^A-Za-z0-9_]/gu, '');
  if (joined === '') {return fallback;}
  return /^\d/u.test(joined) ? `${fallback}${joined}` : joined;
}

interface StructCollectState {
  readonly opts: GoStructOptions;
  readonly defs: string[];
  readonly usedNames: Set<string>;
  needsTime: boolean;
}

function claimStructName(desired: string, used: Set<string>): string {
  let candidate = desired;
  let suffix = 2;
  while (used.has(candidate)) {
    candidate = `${desired}${String(suffix)}`;
    suffix += 1;
  }
  used.add(candidate);
  return candidate;
}

function goScalarType(kind: 'null' | 'union' | 'boolean' | 'integer' | 'float' | 'isoDate' | 'string', state: StructCollectState): string {
  switch (kind) {
    case 'null':
    case 'union':
      return 'any';
    case 'boolean':
      return 'bool';
    case 'integer':
      return 'int64';
    case 'float':
      return 'float64';
    case 'isoDate':
      state.needsTime = true;
      return 'time.Time';
    case 'string':
      return 'string';
  }
}

function goTypeFor(shape: JsonShape, hint: string, state: StructCollectState): string {
  if (shape.kind === 'array') {return `[]${goTypeFor(shape.element, `${hint}Item`, state)}`;}
  if (shape.kind === 'object') {return emitStruct(shape.fields, hint, state);}
  return goScalarType(shape.kind, state);
}

function shouldPointer(field: ObjectField, nullable: boolean, opts: GoStructOptions): boolean {
  return opts.pointersForOptional && (field.optional || nullable);
}

function formatField(field: ObjectField, state: StructCollectState): string {
  const { inner, nullable } = unwrapNullable(field.shape);
  const goName = toGoIdentifier(field.name, 'Field');
  const baseType = goTypeFor(inner, goName, state);
  const usePointer = shouldPointer(field, nullable, state.opts) && baseType !== 'any' && !baseType.startsWith('[]');
  const goType = usePointer ? `*${baseType}` : baseType;
  const tagSuffix = state.opts.omitempty ? ',omitempty' : '';
  return `\t${goName} ${goType} \`json:"${field.name}${tagSuffix}"\``;
}

function emitStruct(fields: readonly ObjectField[], hint: string, state: StructCollectState): string {
  const structName = claimStructName(toGoIdentifier(hint, 'Item'), state.usedNames);
  const lines = fields.map((field) => formatField(field, state));
  const body = lines.length === 0 ? '' : `\n${lines.join('\n')}\n`;
  state.defs.push(`type ${structName} struct {${body}}`);
  return structName;
}

function emitRoot(shape: JsonShape, rootName: string, state: StructCollectState): void {
  if (shape.kind === 'object') {
    emitStruct(shape.fields, rootName, state);
    return;
  }
  if (shape.kind === 'array' && shape.element.kind === 'object') {
    emitStruct(shape.element.fields, rootName, state);
    state.defs.push(`type ${rootName}List = []${rootName}`);
    return;
  }
  state.defs.push(`type ${rootName} = ${goTypeFor(shape, rootName, state)}`);
}

export function jsonToGo(text: string, options: Partial<GoStructOptions> = {}): Result<string> {
  const opts: GoStructOptions = { ...DEFAULT_OPTIONS, ...options };
  const shape = inferJsonShape(text);
  if (!shape.ok) {return shape;}
  const state: StructCollectState = { opts, defs: [], usedNames: new Set(), needsTime: false };
  emitRoot(shape.value, toGoIdentifier(opts.rootName, 'Root'), state);
  const header = state.needsTime ? 'import "time"\n\n' : '';
  return ok(`${header}${state.defs.reverse().join('\n\n')}`);
}
