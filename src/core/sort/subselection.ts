// Sorts whole lines by the selected substring (the key) of each line.
// Example: lines ['x b','y a'] with keys covering 'b' and 'a' -> ['y a','x b'].
// Edge cases: lines whose key range is out of bounds use an empty key.
import type { KeyRange } from '../command';
import type { Comparator } from './comparators';
import { sortBy } from './sortBy';

interface KeyedLine {
  readonly line: string;
  readonly key: string;
}

export function sortBySubselection(lines: readonly string[], keys: readonly KeyRange[], compare: Comparator): string[] {
  const keyed = lines.map((line, index): KeyedLine => {
    const range = keys[index];
    return { line, key: range === undefined ? '' : line.slice(range.start, range.end) };
  });
  return sortBy(keyed, (entry) => entry.key, compare).map((entry) => entry.line);
}
