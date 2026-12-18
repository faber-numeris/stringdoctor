// Unicode helpers: diacritics -> ASCII, non-ASCII -> \uXXXX, \uXXXX -> text, normalization.
// Example: stripDiacritics('Straße café') -> 'Strasse cafe'; toUnicodeEscapes('é😀') -> '\\u00e9\\ud83d\\ude00'.
// Edge cases: surrogate pairs become two \u escapes (valid in Java/JS/JSON); invalid \u sequences stay untouched.
import { toUnicodeEscape, unescapeBackslash, type BackslashSpec } from './backslash';

const SPECIAL_LETTERS: ReadonlyMap<string, string> = new Map([
  ['ß', 'ss'], ['æ', 'ae'], ['Æ', 'AE'], ['œ', 'oe'], ['Œ', 'OE'], ['ø', 'o'], ['Ø', 'O'],
  ['đ', 'd'], ['Đ', 'D'], ['ł', 'l'], ['Ł', 'L'], ['ð', 'd'], ['Ð', 'D'], ['þ', 'th'],
  ['Þ', 'Th'], ['ħ', 'h'], ['Ħ', 'H'], ['ı', 'i'],
]);
const COMBINING_MARKS = /\p{M}/gu;
const ASCII_LIMIT = 0x7f;
const UNICODE_ONLY: BackslashSpec = {
  escapes: new Map(), unescapes: new Map(), allowBraceUnicode: true, allowHexByte: false, escapeControls: false,
};

export type NormalizationForm = 'NFC' | 'NFD' | 'NFKC' | 'NFKD';

export function stripDiacritics(text: string): string {
  const expanded = Array.from(text, (char) => SPECIAL_LETTERS.get(char) ?? char).join('');
  return expanded.normalize('NFD').replace(COMBINING_MARKS, '');
}

export function toUnicodeEscapes(text: string): string {
  const units = Array.from({ length: text.length }, (_, index) => text.charCodeAt(index));
  return units.map((unit) => (unit > ASCII_LIMIT ? toUnicodeEscape(unit) : String.fromCharCode(unit))).join('');
}

export function fromUnicodeEscapes(text: string): string {
  return unescapeBackslash(text, UNICODE_ONLY);
}

export function normalizeText(text: string, form: NormalizationForm): string {
  return text.normalize(form);
}
