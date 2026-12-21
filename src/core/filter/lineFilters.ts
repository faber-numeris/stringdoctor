// Pure line-list filters: grep family, duplicates, empty-line removal.
// Example: removeDuplicates(['a','b','a']) -> ['a','b']; groupByMatch(lines, isMatch, '') -> matches, '', rest.
// Edge cases: O(n) via Set/Map; "empty" means whitespace-only; separators are only added when both groups exist.
import type { LineMatcher } from './pattern';

export function grepLines(lines: readonly string[], matches: LineMatcher): string[] {
  return lines.filter(matches);
}

export function invertedGrepLines(lines: readonly string[], matches: LineMatcher): string[] {
  return lines.filter((line) => !matches(line));
}

export function groupByMatch(lines: readonly string[], matches: LineMatcher, separator: string): string[] {
  const matching = grepLines(lines, matches);
  const rest = invertedGrepLines(lines, matches);
  const hasBothGroups = matching.length > 0 && rest.length > 0;
  return hasBothGroups ? [...matching, separator, ...rest] : [...matching, ...rest];
}

export function removeDuplicates(lines: readonly string[]): string[] {
  const seen = new Set<string>();
  return lines.filter((line) => {
    if (seen.has(line)) {return false;}
    seen.add(line);
    return true;
  });
}

export function keepOnlyDuplicates(lines: readonly string[]): string[] {
  const counts = new Map<string, number>();
  for (const line of lines) {counts.set(line, (counts.get(line) ?? 0) + 1);}
  return lines.filter((line) => (counts.get(line) ?? 0) > 1);
}

export function removeEmptyLines(lines: readonly string[]): string[] {
  return lines.filter((line) => line.trim() !== '');
}

export function removeConsecutiveEmptyLines(lines: readonly string[]): string[] {
  return lines.filter((line, index) => line.trim() !== '' || (lines[index - 1]?.trim() ?? 'x') !== '');
}

/** Duplicate detection by key: returns the indexes of lines to keep (first occurrence wins). */
export function indexesToKeepByKey(keys: readonly string[]): ReadonlySet<number> {
  const seen = new Set<string>();
  const keep = new Set<number>();
  keys.forEach((key, index) => {
    if (seen.has(key)) {return;}
    seen.add(key);
    keep.add(index);
  });
  return keep;
}
