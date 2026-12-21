// Token sorting inside one line, plus character shuffling.
// Example: sortTokens('c, a, b', ',', cmp) -> 'a, b, c' (whitespace around slots is kept in place).
// Edge cases: empty delimiter -> error-free no-op; characters are shuffled per grapheme so emoji stay intact.
import type { RandomSource } from '../services/services';
import type { Comparator } from './comparators';
import { shuffle } from './lineSorts';
import { sortBy } from './sortBy';

const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

interface Slot {
  readonly leading: string;
  readonly trailing: string;
}

function slotOf(part: string): Slot {
  const trimmed = part.trim();
  const start = part.indexOf(trimmed);
  return { leading: part.slice(0, start), trailing: part.slice(start + trimmed.length) };
}

export function sortTokens(text: string, delimiter: string, compare: Comparator): string {
  if (delimiter === '') {return text;}
  const parts = text.split(delimiter);
  const slots = parts.map(slotOf);
  const sorted = sortBy(parts.map((part) => part.trim()), (token) => token, compare);
  return sorted.map((token, index) => `${slots[index]?.leading ?? ''}${token}${slots[index]?.trailing ?? ''}`).join(delimiter);
}

export function shuffleCharacters(text: string, random: RandomSource): string {
  const graphemes = Array.from(graphemeSegmenter.segment(text), (part) => part.segment);
  return shuffle(graphemes, random).join('');
}
