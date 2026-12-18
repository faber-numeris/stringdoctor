// Builds string comparators for the three sort modes; Intl.Collator instances are cached.
// Example: createComparator({mode:'natural',...})('file2','file10') < 0; 'binary' compares UTF-16 code units.
// Edge cases: an empty or invalid locale falls back to the runtime default instead of throwing.
import type { Settings } from '../settings';

export type Comparator = (left: string, right: string) => number;
export type ComparatorSettings = Pick<Settings, 'sortMode' | 'sortLocale' | 'sortNumeric'>;

const collatorCache = new Map<string, Intl.Collator>();

function collatorFor(locale: string, numeric: boolean): Intl.Collator {
  const cacheKey = `${locale}|${String(numeric)}`;
  const cached = collatorCache.get(cacheKey);
  if (cached !== undefined) return cached;
  const collator = buildCollator(locale, numeric);
  collatorCache.set(cacheKey, collator);
  return collator;
}

function buildCollator(locale: string, numeric: boolean): Intl.Collator {
  try {
    return new Intl.Collator(locale === '' ? undefined : locale, { numeric });
  } catch {
    return new Intl.Collator(undefined, { numeric });
  }
}

export function compareBinary(left: string, right: string): number {
  if (left < right) return -1;
  return left > right ? 1 : 0;
}

export function createComparator(settings: ComparatorSettings): Comparator {
  if (settings.sortMode === 'binary') return compareBinary;
  const numeric = settings.sortMode === 'natural' || settings.sortNumeric;
  const collator = collatorFor(settings.sortLocale, numeric);
  return (left, right) => collator.compare(left, right);
}

export function reverseComparator(comparator: Comparator): Comparator {
  return (left, right) => comparator(right, left);
}
