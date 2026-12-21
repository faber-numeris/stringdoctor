// Exact decimal arithmetic on number literals using BigInt (no precision loss beyond 2^53).
// Example: addToNumber('007', 3n) -> '010'; addToNumber('-1', 2n) -> '1'; addToNumber('1.99', 1n) -> '2.99'.
// Edge cases: zero padding is kept, the sign flips naturally, "-0" never appears, decimals keep their scale.
const LITERAL_PATTERN = /^(-?)(\d+)(?:\.(\d+))?$/u;
const DECIMAL_RADIX = 10;
const TEN = BigInt(DECIMAL_RADIX);
const NEGATIVE_ONE = BigInt(-1);
const ZERO = BigInt(0);

export function addToNumber(literal: string, step: bigint): string | undefined {
  const match = LITERAL_PATTERN.exec(literal);
  const [, sign, integerDigits, fractionDigits = ''] = match ?? [];
  if (match === null || integerDigits === undefined) {return undefined;}
  const scale = fractionDigits.length;
  const signed = BigInt(integerDigits + fractionDigits) * (sign === '-' ? NEGATIVE_ONE : BigInt(1));
  const total = signed + step * TEN ** BigInt(scale);
  return formatScaled(total, scale, integerDigits);
}

function formatScaled(total: bigint, scale: number, originalInteger: string): string {
  const isNegative = total < ZERO;
  const digits = (isNegative ? -total : total).toString().padStart(scale + 1, '0');
  const splitAt = digits.length - scale;
  const integerPart = digits.slice(0, splitAt);
  const wasPadded = originalInteger.length > 1 && originalInteger.startsWith('0');
  const paddedInteger = wasPadded ? integerPart.padStart(originalInteger.length, '0') : integerPart;
  const fractionPart = scale > 0 ? `.${digits.slice(splitAt)}` : '';
  return `${isNegative ? '-' : ''}${paddedInteger}${fractionPart}`;
}
