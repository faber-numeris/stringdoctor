// Line-list sorting strategies. Each takes lines and returns a new ordered list.
// Example: sortCaseInsensitive(['b','A'], cmp) -> ['A','b'].
// Edge cases: ASCII natural and binary sorts use Int32Array index sorting so 1M lines sort < 1 s.
import type { RandomSource } from '../services/services';
import type { Comparator } from './comparators';
import { sortBy } from './sortBy';

const HEX_PREFIX = /^\s*(?:0x)?([0-9a-f]+)/iu;

export function reverseLines(lines: readonly string[]): string[] {
  return [...lines].reverse();
}

function indexArray(length: number): Int32Array {
  const indexes = new Int32Array(length);
  for (let i = 0; i < length; i += 1) {indexes[i] = i;}
  return indexes;
}

function pickByIndexes(lines: readonly string[], indexes: Int32Array): string[] {
  const result = new Array<string>(lines.length);
  for (let i = 0; i < lines.length; i += 1) {result[i] = lines[indexes[i] ?? 0] ?? '';}
  return result;
}

function buildNaturalKeys(strings: readonly string[], keyFn: (text: string) => string | undefined): string[] | undefined {
  const keys = new Array<string>(strings.length);
  for (let i = 0; i < strings.length; i += 1) {
    const key = keyFn(strings[i] ?? '');
    if (key === undefined) {return undefined;}
    keys[i] = key;
  }
  return keys;
}

interface NaturalSortInput {
  readonly lines: readonly string[];
  readonly keyStrings: readonly string[];
  readonly keys: readonly string[];
  readonly compare: Comparator;
  readonly dir: 1 | -1;
}

function compareNaturalTie(input: NaturalSortInput, left: number, right: number): number {
  const leftText = input.keyStrings[left];
  const rightText = input.keyStrings[right];
  if (leftText === undefined || rightText === undefined || leftText === rightText) {return left - right;}
  return input.compare(leftText, rightText) || left - right;
}

function compareNaturalEntry(input: NaturalSortInput, left: number, right: number): number {
  const leftKey = input.keys[left];
  const rightKey = input.keys[right];
  if (leftKey !== undefined && rightKey !== undefined && leftKey !== rightKey) {
    return leftKey < rightKey ? -input.dir : input.dir;
  }
  return compareNaturalTie(input, left, right);
}

function sortWithNaturalKeys(input: NaturalSortInput): string[] {
  const indexes = indexArray(input.lines.length);
  indexes.sort((left, right) => compareNaturalEntry(input, left, right));
  return pickByIndexes(input.lines, indexes);
}

function tryFastNaturalSort(lines: readonly string[], keyStrings: readonly string[], compare: Comparator): string[] | undefined {
  if (compare.naturalKey === undefined) {return undefined;}
  const keys = buildNaturalKeys(keyStrings, compare.naturalKey);
  if (keys === undefined) {return undefined;}
  return sortWithNaturalKeys({ lines, keyStrings, keys, compare, dir: compare.direction ?? 1 });
}

export function sortPlain(lines: readonly string[], compare: Comparator): string[] {
  const fast = tryFastNaturalSort(lines, lines, compare);
  if (fast !== undefined) {return fast;}
  const indexes = indexArray(lines.length);
  indexes.sort((left, right) => compare(lines[left] ?? '', lines[right] ?? '') || left - right);
  return pickByIndexes(lines, indexes);
}

export function sortCaseInsensitive(lines: readonly string[], compare: Comparator): string[] {
  const lower = lines.map((line) => line.toLowerCase());
  const fast = tryFastNaturalSort(lines, lower, compare);
  if (fast !== undefined) {return fast;}
  const indexes = indexArray(lines.length);
  indexes.sort((left, right) => compare(lower[left] ?? '', lower[right] ?? '') || left - right);
  return pickByIndexes(lines, indexes);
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
  if (left === undefined || right === undefined) {return Number(left === undefined) - Number(right === undefined);}
  if (left < right) {return -1;}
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
    if (current === undefined || other === undefined) {continue;}
    result[index] = other;
    result[swapWith] = current;
  }
  return result;
}
