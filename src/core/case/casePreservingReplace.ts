// Replaces occurrences of an identifier while preserving each occurrence's case format.
// Example: replacePreservingCase('foo_bar FOO_BAR FooBar', 'fooBar', 'bazQux', opts) -> 'baz_qux BAZ_QUX BazQux'.
// Edge cases: respects word/camelCase boundaries so 'bar' does not touch 'foobar'; errors if find has no words.
import { err, ok, type Result } from '../result';
import { tokenize } from '../text/tokenizer';
import { type AcronymMode, CASE_FORMATS, type CaseFormat, renderWords } from './formats';

export interface CaseReplaceResult {
  readonly text: string;
  readonly count: number;
}

export interface CaseReplaceInput {
  readonly text: string;
  readonly find: string;
  readonly replace: string;
  readonly acronyms: AcronymMode;
}

interface MatchBounds {
  readonly start: number;
  readonly end: number;
  readonly value: string;
}

const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/gu;
const ALPHA_NUM = /^[\p{L}\p{N}]$/u;
const LOWER = /^\p{Ll}$/u;
const UPPER = /^\p{Lu}$/u;
const SEPARATOR_CHARS = new Set(['_', '-', '.', ' ']);

function escapeRegex(word: string): string {
  return word.replace(REGEX_SPECIAL, '\\$&');
}

function hasValidStart(text: string, start: number, firstChar: string): boolean {
  if (start === 0) {return true;}
  const previous = text.charAt(start - 1);
  if (!ALPHA_NUM.test(previous)) {return true;}
  return LOWER.test(previous) && UPPER.test(firstChar);
}

function hasValidEnd(text: string, end: number, lastChar: string): boolean {
  if (end === text.length) {return true;}
  const next = text.charAt(end);
  if (!ALPHA_NUM.test(next)) {return true;}
  return LOWER.test(lastChar) && UPPER.test(next);
}

function detectFormat(matched: string, acronyms: AcronymMode): CaseFormat {
  const { words } = tokenize(matched);
  const found = CASE_FORMATS.find((format) => renderWords(words, format, acronyms) === matched);
  if (found !== undefined) {return found;}
  if (matched === matched.toUpperCase() && matched !== matched.toLowerCase()) {return CASE_FORMATS[3];} // SCREAMING_SNAKE_CASE
  const firstChar = matched.charAt(0);
  return UPPER.test(firstChar) ? CASE_FORMATS[1] : CASE_FORMATS[0]; // PascalCase vs camelCase
}

function hasConsistentSeparators(matched: string, wordCount: number): boolean {
  if (wordCount <= 2) {return true;}
  const used = new Set(Array.from(matched).filter((char) => SEPARATOR_CHARS.has(char)));
  return used.size <= 1;
}

function findMatches(text: string, findWords: readonly string[]): MatchBounds[] {
  const pattern = new RegExp(findWords.map((word) => escapeRegex(word)).join('[_\\-. ]?'), 'giu');
  const matches: MatchBounds[] = [];
  for (const hit of text.matchAll(pattern)) {
    const start = hit.index;
    const value = hit[0];
    const end = start + value.length;
    if (!hasValidStart(text, start, value.charAt(0)) || !hasValidEnd(text, end, value.charAt(value.length - 1))) {continue;}
    if (hasConsistentSeparators(value, findWords.length)) {matches.push({ start, end, value });}
  }
  return matches;
}

function applyReplacements(text: string, matches: readonly MatchBounds[], render: (matched: string) => string): string {
  const parts: string[] = [];
  let cursor = 0;
  for (const match of matches) {
    parts.push(text.slice(cursor, match.start), render(match.value));
    cursor = match.end;
  }
  parts.push(text.slice(cursor));
  return parts.join('');
}

export function replacePreservingCase(input: CaseReplaceInput): Result<CaseReplaceResult> {
  const { text, find, replace, acronyms } = input;
  const findWords = tokenize(find).words;
  if (findWords.length === 0) {return err('Search text must contain at least one word');}
  const replaceTokens = tokenize(replace);
  const replaceWords = replaceTokens.words.length > 0 ? replaceTokens.words : [replace];
  const matches = findMatches(text, findWords);
  if (matches.length === 0) {return ok({ text, count: 0 });}
  const replaced = applyReplacements(text, matches, (matched) =>
    renderWords(replaceWords, detectFormat(matched, acronyms), acronyms),
  );
  return ok({ text: replaced, count: matches.length });
}
