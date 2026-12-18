// Branded numbers so an Offset can never be passed where a LineNumber is expected.
// Example: const at: Offset = toOffset(12);
declare const brand: unique symbol;
type Brand<T, Name extends string> = T & { readonly [brand]: Name };

export type Offset = Brand<number, 'Offset'>;
export type LineNumber = Brand<number, 'LineNumber'>;

export function toOffset(value: number): Offset {
  return value as Offset;
}

export function toLineNumber(value: number): LineNumber {
  return value as LineNumber;
}
