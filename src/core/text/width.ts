// Terminal-style display width: East-Asian wide and emoji graphemes count 2, combining marks 0.
// Example: displayWidth('abc') -> 3; displayWidth('日本') -> 4; displayWidth('e\u0301') -> 1.
// Edge cases: tabs are expanded with `visualColumn`, not here; a hand-written range table, no dependency.
/* eslint-disable no-magic-numbers -- Unicode range table: every number is data (see docs/DECISIONS.md #006) */
type Range = readonly [number, number];

// Wide (W) and Fullwidth (F) blocks from Unicode East Asian Width data, merged for compactness.
const WIDE_RANGES: readonly Range[] = [
  [0x1100, 0x115f], [0x231a, 0x231b], [0x2e80, 0x303e], [0x3041, 0x33ff], [0x3400, 0x4dbf],
  [0x4e00, 0x9fff], [0xa000, 0xa4cf], [0xa960, 0xa97f], [0xac00, 0xd7a3], [0xf900, 0xfaff],
  [0xfe30, 0xfe6f], [0xff00, 0xff60], [0xffe0, 0xffe6], [0x1f300, 0x1f64f], [0x1f900, 0x1f9ff],
  [0x20000, 0x3fffd],
];
/* eslint-enable no-magic-numbers */
const MARK_PATTERN = /^\p{M}+$/u;
const EMOJI_PATTERN = /\p{Extended_Pictographic}/u;
const NARROW = 1;
const WIDE = 2;
const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

function isWideCodePoint(code: number): boolean {
  return WIDE_RANGES.some(([first, last]) => code >= first && code <= last);
}

function graphemeWidth(grapheme: string): number {
  if (MARK_PATTERN.test(grapheme)) return 0;
  if (EMOJI_PATTERN.test(grapheme)) return WIDE;
  return isWideCodePoint(grapheme.codePointAt(0) ?? 0) ? WIDE : NARROW;
}

export function displayWidth(text: string): number {
  let total = 0;
  for (const { segment } of graphemeSegmenter.segment(text)) total += graphemeWidth(segment);
  return total;
}

/** Column reached after printing `text`, expanding tabs to the next multiple of `tabSize`. */
export function visualColumn(text: string, tabSize: number): number {
  let column = 0;
  for (const char of text) {
    column = char === '\t' ? column + tabSize - (column % tabSize) : column + displayWidth(char);
  }
  return column;
}

export function padToWidth(text: string, width: number, alignment: 'left' | 'right' | 'center'): string {
  const gap = Math.max(0, width - displayWidth(text));
  if (alignment === 'left') return text + ' '.repeat(gap);
  if (alignment === 'right') return ' '.repeat(gap) + text;
  const before = Math.floor(gap / 2);
  return ' '.repeat(before) + text + ' '.repeat(gap - before);
}
