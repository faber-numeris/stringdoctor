// Swap/reverse helpers: reverse letters, swap first and last item of words/characters/lines/tokens.
// Example: swapWords('one two three') -> 'three two one'; reverseLetters('a😀b') -> 'b😀a'.
// Edge cases: reversal and swaps are grapheme-aware; whitespace/delimiter slots stay where they were.
const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export function splitGraphemes(text: string): string[] {
  return Array.from(graphemeSegmenter.segment(text), (part) => part.segment);
}

export function reverseLetters(text: string): string {
  return splitGraphemes(text).reverse().join('');
}

function swapEnds<Item>(items: readonly Item[]): Item[] {
  const result = [...items];
  const first = result[0];
  const last = result.at(-1);
  if (first === undefined || last === undefined) return result;
  result[0] = last;
  result[result.length - 1] = first;
  return result;
}

export function swapCharacters(text: string): string {
  return swapEnds(splitGraphemes(text)).join('');
}

export function swapLines(text: string): string {
  return swapEnds(text.split('\n')).join('\n');
}

/** Swaps the first and last non-delimiter part, leaving surrounding whitespace in its slot. */
export function swapTokens(text: string, delimiter: string): string {
  if (delimiter === '') return text;
  const parts = text.split(delimiter);
  const swapped = swapEnds(parts.map((part) => part.trim()));
  return parts
    .map((part, index) => {
      const start = part.indexOf(part.trim());
      return part.slice(0, start) + (swapped[index] ?? '') + part.slice(start + part.trim().length);
    })
    .join(delimiter);
}

const WHITESPACE_RUN = /(\s+)/u;

export function swapWords(text: string): string {
  const parts = text.split(WHITESPACE_RUN);
  const words = parts.filter((_, index) => index % 2 === 0);
  const swapped = swapEnds(words);
  return parts.map((part, index) => (index % 2 === 0 ? (swapped[index / 2] ?? part) : part)).join('');
}

/** Rotates texts one place to the right so two selections swap and more selections cycle. */
export function rotateTexts(texts: readonly string[]): string[] {
  const last = texts.at(-1);
  return last === undefined ? [] : [last, ...texts.slice(0, -1)];
}
