// Converts JSON to TypeScript exported interfaces using the shared JsonShape model.
// Example: '{"id":1,"tags":["a"]}' -> 'export interface Root {\n  id: number;\n  tags: string[];\n}'.
import { ok, type Result } from '../../result';
import { tokenize } from '../../text/tokenizer';
import { inferJsonShape, type JsonShape, type ObjectField, unwrapNullable } from './jsonShape';

interface CollectState {
  readonly defs: string[];
  readonly usedNames: Set<string>;
}

const VALID_TS_ID = /^[A-Za-z_$][A-Za-z0-9_$]*$/u;

function toPascal(raw: string, fallback: string): string {
  const words = tokenize(raw).words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  const joined = words.join('').replace(/[^A-Za-z0-9_$]/gu, '');
  if (joined === '') {return fallback;}
  return /^\d/u.test(joined) ? `${fallback}${joined}` : joined;
}

function claimName(desired: string, used: Set<string>): string {
  let candidate = desired;
  let n = 2;
  while (used.has(candidate)) {
    candidate = `${desired}${String(n)}`;
    n += 1;
  }
  used.add(candidate);
  return candidate;
}

function tsScalarType(kind: 'null' | 'boolean' | 'integer' | 'float' | 'isoDate' | 'string'): string {
  switch (kind) {
    case 'null':
      return 'null';
    case 'boolean':
      return 'boolean';
    case 'integer':
    case 'float':
      return 'number';
    case 'isoDate':
    case 'string':
      return 'string';
  }
}

function tsTypeFor(shape: JsonShape, hint: string, state: CollectState): string {
  if (shape.kind === 'array') {
    const elem = tsTypeFor(shape.element, `${hint}Item`, state);
    return elem.includes(' | ') ? `(${elem})[]` : `${elem}[]`;
  }
  if (shape.kind === 'object') {return emitInterface(shape.fields, hint, state);}
  if (shape.kind === 'union') {return shape.variants.map((variant) => tsTypeFor(variant, hint, state)).join(' | ');}
  return tsScalarType(shape.kind);
}

function formatProperty(field: ObjectField, state: CollectState): string {
  const { inner, nullable } = unwrapNullable(field.shape);
  const propName = VALID_TS_ID.test(field.name) ? field.name : JSON.stringify(field.name);
  const base = tsTypeFor(inner, toPascal(field.name, 'Field'), state);
  const typeExpr = nullable && inner.kind !== 'null' ? `${base} | null` : base;
  return `  ${propName}${field.optional ? '?' : ''}: ${typeExpr};`;
}

function emitInterface(fields: readonly ObjectField[], hint: string, state: CollectState): string {
  const name = claimName(toPascal(hint, 'Item'), state.usedNames);
  const body = fields.map((field) => formatProperty(field, state)).join('\n');
  state.defs.push(body === '' ? `export interface ${name} {}` : `export interface ${name} {\n${body}\n}`);
  return name;
}

export function jsonToTs(text: string): Result<string> {
  const shape = inferJsonShape(text);
  if (!shape.ok) {return shape;}
  const state: CollectState = { defs: [], usedNames: new Set() };
  if (shape.value.kind === 'object') {
    emitInterface(shape.value.fields, 'Root', state);
  } else {
    const typeExpr = tsTypeFor(shape.value, 'RootItem', state);
    state.defs.push(`export type Root = ${typeExpr};`);
  }
  return ok(state.defs.reverse().join('\n\n'));
}
