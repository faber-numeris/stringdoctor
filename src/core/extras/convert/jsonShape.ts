// Shared intermediate shape inferred from JSON values for Go, TypeScript and Zod converters.
// Example: inferJsonShape('[{"a":1},{"a":1.5,"b":"2026-01-01T00:00:00Z"}]') -> array of { a: float, b?: isoDate }.
import { err, ok, type Result } from '../../result';

export interface ObjectField {
  readonly name: string;
  readonly shape: JsonShape;
  readonly optional: boolean;
}

export type JsonShape =
  | { readonly kind: 'null' }
  | { readonly kind: 'boolean' }
  | { readonly kind: 'integer' }
  | { readonly kind: 'float' }
  | { readonly kind: 'isoDate' }
  | { readonly kind: 'string' }
  | { readonly kind: 'array'; readonly element: JsonShape }
  | { readonly kind: 'object'; readonly fields: readonly ObjectField[] }
  | { readonly kind: 'union'; readonly variants: readonly JsonShape[] };

const ISO_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/u;

function isIsoDateTime(value: string): boolean {
  return ISO_DATETIME.test(value) && !Number.isNaN(Date.parse(value));
}

function shapeOfScalar(value: unknown): JsonShape | undefined {
  if (value === null) {return { kind: 'null' };}
  if (typeof value === 'boolean') {return { kind: 'boolean' };}
  if (typeof value === 'number') {return { kind: Number.isInteger(value) ? 'integer' : 'float' };}
  if (typeof value === 'string') {return { kind: isIsoDateTime(value) ? 'isoDate' : 'string' };}
  return undefined;
}

function shapeOfValue(value: unknown): JsonShape {
  const scalar = shapeOfScalar(value);
  if (scalar !== undefined) {return scalar;}
  if (Array.isArray(value)) {return shapeOfArray(value);}
  const record = value as Record<string, unknown>;
  const fields = Object.entries(record).map(([name, val]) => ({ name, shape: shapeOfValue(val), optional: false }));
  return { kind: 'object', fields };
}

function shapeOfArray(items: readonly unknown[]): JsonShape {
  if (items.length === 0) {return { kind: 'array', element: { kind: 'null' } };}
  const element = items.slice(1).reduce<JsonShape>((acc, item) => mergeShapes(acc, shapeOfValue(item)), shapeOfValue(items[0]));
  return { kind: 'array', element };
}

function mergeObjects(left: readonly ObjectField[], right: readonly ObjectField[]): JsonShape {
  const rightMap = new Map(right.map((field) => [field.name, field]));
  const leftNames = new Set(left.map((field) => field.name));
  const merged = left.map((field): ObjectField => {
    const other = rightMap.get(field.name);
    if (other === undefined) {return { ...field, optional: true };}
    return { name: field.name, shape: mergeShapes(field.shape, other.shape), optional: field.optional || other.optional };
  });
  for (const field of right) {
    if (!leftNames.has(field.name)) {merged.push({ ...field, optional: true });}
  }
  return { kind: 'object', fields: merged };
}

function sameField(left: ObjectField, right: ObjectField | undefined): boolean {
  return right !== undefined && left.name === right.name && left.optional === right.optional && sameShape(left.shape, right.shape);
}

function sameShape(left: JsonShape, right: JsonShape): boolean {
  if (left.kind !== right.kind) {return false;}
  if (left.kind === 'array' && right.kind === 'array') {return sameShape(left.element, right.element);}
  if (left.kind === 'object' && right.kind === 'object') {
    return left.fields.length === right.fields.length && left.fields.every((field, index) => sameField(field, right.fields[index]));
  }
  return true;
}

function isNumberPair(left: JsonShape, right: JsonShape): boolean {
  return (left.kind === 'integer' || left.kind === 'float') && (right.kind === 'integer' || right.kind === 'float');
}

function isStringPair(left: JsonShape, right: JsonShape): boolean {
  return (left.kind === 'isoDate' || left.kind === 'string') && (right.kind === 'isoDate' || right.kind === 'string');
}

function tryMergeScalarFamily(left: JsonShape, right: JsonShape): JsonShape | undefined {
  if (isNumberPair(left, right)) {return { kind: left.kind === 'float' || right.kind === 'float' ? 'float' : 'integer' };}
  if (isStringPair(left, right)) {return { kind: left.kind === 'string' || right.kind === 'string' ? 'string' : 'isoDate' };}
  return undefined;
}

function tryMergeSameFamily(left: JsonShape, right: JsonShape): JsonShape | undefined {
  const scalar = tryMergeScalarFamily(left, right);
  if (scalar !== undefined) {return scalar;}
  if (left.kind === 'array' && right.kind === 'array') {return { kind: 'array', element: mergeShapes(left.element, right.element) };}
  if (left.kind === 'object' && right.kind === 'object') {return mergeObjects(left.fields, right.fields);}
  return undefined;
}

function addVariant(variants: JsonShape[], candidate: JsonShape): void {
  if (candidate.kind === 'union') {
    for (const inner of candidate.variants) {addVariant(variants, inner);}
    return;
  }
  const index = variants.findIndex((item) => item.kind === candidate.kind || tryMergeSameFamily(item, candidate) !== undefined);
  const existing = index === -1 ? undefined : variants[index];
  if (existing === undefined) {
    variants.push(candidate);
    return;
  }
  variants[index] = tryMergeSameFamily(existing, candidate) ?? existing;
}

function mergeShapes(left: JsonShape, right: JsonShape): JsonShape {
  if (sameShape(left, right)) {return left;}
  const merged = tryMergeSameFamily(left, right);
  if (merged !== undefined) {return merged;}
  const variants: JsonShape[] = [];
  addVariant(variants, left);
  addVariant(variants, right);
  return variants.length === 1 && variants[0] !== undefined ? variants[0] : { kind: 'union', variants };
}

export function inferJsonShape(text: string): Result<JsonShape> {
  try {
    const parsed: unknown = JSON.parse(text);
    return ok(shapeOfValue(parsed));
  } catch (error) {
    return err(error instanceof Error ? error.message : 'Invalid JSON');
  }
}

export function unwrapNullable(shape: JsonShape): { readonly inner: JsonShape; readonly nullable: boolean } {
  if (shape.kind !== 'union') {return { inner: shape, nullable: shape.kind === 'null' };}
  const nonNull = shape.variants.filter((variant) => variant.kind !== 'null');
  const nullable = nonNull.length < shape.variants.length;
  if (nonNull.length === 1 && nonNull[0] !== undefined) {return { inner: nonNull[0], nullable };}
  return { inner: nonNull.length === 0 ? { kind: 'null' } : { kind: 'union', variants: nonNull }, nullable };
}
