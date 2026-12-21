// Converts JSON to a Zod schema definition using the shared JsonShape model.
// Example: '{"id":1,"at":"2026-01-01T00:00:00Z"}' -> z.object({ id: z.number().int(), at: z.string().datetime() }).
import { ok, type Result } from '../../result';
import { inferJsonShape, type JsonShape, type ObjectField, unwrapNullable } from './jsonShape';

const VALID_ID = /^[A-Za-z_$][A-Za-z0-9_$]*$/u;

const SCALAR_ZOD: Readonly<Record<string, string>> = {
  null: 'z.null()',
  boolean: 'z.boolean()',
  integer: 'z.number().int()',
  float: 'z.number()',
  isoDate: 'z.string().datetime()',
  string: 'z.string()',
};

function zodForShape(shape: JsonShape, indent: string): string {
  const scalar = SCALAR_ZOD[shape.kind];
  if (scalar !== undefined) {return scalar;}
  if (shape.kind === 'array') {return `z.array(${zodForShape(shape.element, indent)})`;}
  if (shape.kind === 'union') {return `z.union([${shape.variants.map((v) => zodForShape(v, indent)).join(', ')}])`;}
  if (shape.kind === 'object') {return zodForObject(shape.fields, indent);}
  return 'z.unknown()';
}

function zodForField(field: ObjectField, indent: string): string {
  const { inner, nullable } = unwrapNullable(field.shape);
  const key = VALID_ID.test(field.name) ? field.name : JSON.stringify(field.name);
  let schema = zodForShape(inner, indent);
  if (nullable && inner.kind !== 'null') {schema += '.nullable()';}
  if (field.optional) {schema += '.optional()';}
  return `${indent}${key}: ${schema},`;
}

function zodForObject(fields: readonly ObjectField[], indent: string): string {
  if (fields.length === 0) {return 'z.object({})';}
  const innerIndent = `${indent}  `;
  const lines = fields.map((field) => zodForField(field, innerIndent));
  return `z.object({\n${lines.join('\n')}\n${indent}})`;
}

export function jsonToZod(text: string): Result<string> {
  const shape = inferJsonShape(text);
  if (!shape.ok) {return shape;}
  return ok(`import { z } from 'zod';\n\nexport const RootSchema = ${zodForShape(shape.value, '')};`);
}
