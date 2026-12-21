// Locates numbers in text and rewrites them through a callback.
// Example: replaceNumbers('a1 b-2', true, (n) => n + '!') -> 'a1! b-2!'.
// Edge cases: '-' is a sign only when not glued to a letter/digit ("item-5" is item, 5); "1.5" is one number
// unless decimals are disabled, in which case "1" and "5" are two numbers.
const WITH_DECIMALS = /(?:(?<![\p{L}\p{N}_])-)?\d+(?:\.\d+)?/gu;
const INTEGERS_ONLY = /(?:(?<![\p{L}\p{N}_])-)?\d+/gu;

export type DecimalHandling = 'decimals' | 'integers';

function patternFor(handling: DecimalHandling): RegExp {
  return handling === 'decimals' ? WITH_DECIMALS : INTEGERS_ONLY;
}

export function findNumbers(text: string, handling: DecimalHandling): readonly string[] {
  return text.match(patternFor(handling)) ?? [];
}

export function replaceNumbers(
  text: string,
  handling: DecimalHandling,
  transform: (literal: string, index: number) => string,
): string {
  let index = 0;
  return text.replace(patternFor(handling), (literal) => transform(literal, index++));
}
