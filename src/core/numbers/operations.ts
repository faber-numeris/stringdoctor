// Pure number operations over text: step, duplicate-step, sequence, make-unique.
// Example: stepNumbers('a 9 b 08', 1n, 'decimals') -> 'a 10 b 09'.
// Edge cases: texts without numbers return an error; steps beyond 2^53 are exact thanks to BigInt.
import { err, ok, type Result } from '../result';
import { addToNumber } from './arithmetic';
import { findNumbers, replaceNumbers, type DecimalHandling } from './findNumbers';

const NO_NUMBERS = 'No numbers found';

function shift(literal: string, step: bigint): string {
  return addToNumber(literal, step) ?? literal;
}

export function stepNumbers(text: string, step: bigint, handling: DecimalHandling): Result<string> {
  if (findNumbers(text, handling).length === 0) {return err(NO_NUMBERS);}
  return ok(replaceNumbers(text, handling, (literal) => shift(literal, step)));
}

export function duplicateAndStep(text: string, step: bigint, handling: DecimalHandling): Result<string> {
  const stepped = stepNumbers(text, step, handling);
  return stepped.ok ? ok(`${text}\n${stepped.value}`) : stepped;
}

/** First selection stays; selection i gets its first number set to (first number + i * step). */
export function createSequence(texts: readonly string[], step: bigint, handling: DecimalHandling): readonly Result<string>[] {
  const start = findNumbers(texts[0] ?? '', handling)[0];
  if (start === undefined) {return texts.map(() => err(NO_NUMBERS));}
  return texts.map((text, position) => {
    const next = BigInt(position) * step;
    if (findNumbers(text, handling).length === 0) {return err(NO_NUMBERS);}
    return ok(replaceNumbers(text, handling, (literal, index) => (index === 0 ? sequenceValue(start, literal, next) : literal)));
  });
}

function sequenceValue(start: string, literal: string, offset: bigint): string {
  const startValue = shift(start, offset);
  return offset === BigInt(0) ? literal : startValue;
}

/** Makes repeated numbers unique by bumping later duplicates to the next free value. */
export function makeNumbersUnique(texts: readonly string[], step: bigint, handling: DecimalHandling): readonly Result<string>[] {
  const taken = new Set<string>();
  return texts.map((text) => ok(replaceNumbers(text, handling, (literal) => claimFreeNumber(literal, step, taken))));
}

function claimFreeNumber(literal: string, step: bigint, taken: Set<string>): string {
  let candidate = literal;
  while (taken.has(candidate)) {candidate = shift(candidate, step);}
  taken.add(candidate);
  return candidate;
}
