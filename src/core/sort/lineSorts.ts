// Line-list sorting strategies. Each takes lines and returns a new ordered list.
// Example: sortCaseInsensitive(['b','A'], cmp) -> ['A','b'].
// Edge cases: lines without a hex prefix sort last; shuffling uses the injected RandomSource.
import type { RandomSource } from '../services/services';
import type { Comparator } from './comparators';
import { sortBy } from './sortBy';

const HEX_PREFIX = /^\s*(?:0x)?([0-9a-f]+)/iu;

export function reverseLines(lines: readonly string[]): string[] {
  return [...lines].reverse();
}

export function sortPlain(lines: readonly string[], compare: Comparator): string[] {
  return sortBy(lines, (line) => line, compare);
}

export function sortCaseInsensitive(lines: readonly string[], compare: Comparator): string[] {
  return sortBy(lines, (line) => line.toLowerCase(), compare);
}

export type Direction = 'asc' | 'desc';

export function sortByLength(lines: readonly string[], direction: Direction): string[] {
  const compare = direction === 'asc' ? (left: number, right: number) => left - right : (left: number, right: number) => right - left;
  return sortBy(lines, (line) => Array.from(line).length, compare);
}

function hexKey(line: string): bigint | undefined {
  const digits = HEX_PREFIX.exec(line)?.[1];
  return digits === undefined ? undefined : BigInt(`0x${digits}`);
}

function compareOptionalBigInt(left: bigint | undefined, right: bigint | undefined): number {
  if (left === undefined || right === undefined) return Number(left === undefined) - Number(right === undefined);
  if (left < right) return -1;
  return left > right ? 1 : 0;
}

export function sortHexadecimally(lines: readonly string[]): string[] {
  return sortBy(lines, hexKey, compareOptionalBigInt);
}

/** Fisher-Yates; O(n) and unbiased given a uniform RandomSource. */
export function shuffle<Item>(items: readonly Item[], random: RandomSource): Item[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapWith = Math.floor(random.nextFloat() * (index + 1));
    const current = result[index];
    const other = result[swapWith];
    if (current === undefined || other === undefined) continue;
    result[index] = other;
    result[swapWith] = current;
  }
  return result;
}
