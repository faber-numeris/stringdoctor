// Branded number for line numbers so lines cannot be mixed with plain offsets.
// Example: const line: LineNumber = toLineNumber(12);
declare const brand: unique symbol;
type Brand<T, Name extends string> = T & { readonly [brand]: Name };

export type LineNumber = Brand<number, 'LineNumber'>;

export function toLineNumber(value: number): LineNumber {
  return value as LineNumber;
}
