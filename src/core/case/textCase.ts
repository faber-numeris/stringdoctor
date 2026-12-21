// Whole-text casing transforms that are not word-format based.
// Example: invertCase('aBc') -> 'AbC'; toTitleCase('the lord of the rings') -> 'The Lord of the Rings'.
// Edge cases: invert keeps characters whose case mapping changes length (ß); title keeps first/last word capitalized.
const SMALL_WORDS: ReadonlySet<string> = new Set([
  'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'nor', 'of', 'on', 'or', 'the', 'to',
]);

function swapCase(char: string): string {
  const upper = char.toUpperCase();
  const lower = char.toLowerCase();
  if (char === upper && char !== lower) {return lower;}
  if (char === lower && char !== upper && upper.length === char.length) {return upper;}
  return char;
}

export function invertCase(text: string): string {
  return Array.from(text, swapCase).join('');
}

export function capitalizeFirst(text: string): string {
  const [head = '', ...tail] = Array.from(text);
  return head.toUpperCase() + tail.join('');
}

function titleWord(word: string, isEdge: boolean): string {
  const lower = word.toLowerCase();
  return !isEdge && SMALL_WORDS.has(lower) ? lower : capitalizeFirst(lower);
}

export function toTitleCase(text: string): string {
  const parts = text.split(/(\s+)/u);
  const wordIndexes = parts.flatMap((part, index) => (/^\s*$/u.test(part) ? [] : [index]));
  const lastWord = wordIndexes.at(-1);
  return parts
    .map((part, index) => (wordIndexes.includes(index) ? titleWord(part, index === wordIndexes[0] || index === lastWord) : part))
    .join('');
}
