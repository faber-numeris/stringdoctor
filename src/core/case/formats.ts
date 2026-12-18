// Declarative table of case formats: each is a word-renderer plus a separator.
// Example: camel.render(['parse','XML']) -> "parseXml" (normalize) / "parseXML" (preserve).
// Edge case: Spring env and SCREAMING_SNAKE render identically; they differ only by id/title.
export type AcronymMode = 'preserve' | 'normalize';
export type WordCasing = 'lower' | 'upper' | 'capitalized';

export interface CaseFormat {
  readonly id: string;
  readonly title: string;
  readonly separator: string;
  /** Casing of the first word, then of the following words. */
  readonly first: WordCasing;
  readonly rest: WordCasing;
  /** Whether all-caps words (acronyms) may be kept as-is when acronyms=preserve. */
  readonly keepsAcronyms: boolean;
}

export const CASE_FORMATS = [
  { id: 'camelCase', title: 'camelCase', separator: '', first: 'lower', rest: 'capitalized', keepsAcronyms: true },
  { id: 'PascalCase', title: 'PascalCase', separator: '', first: 'capitalized', rest: 'capitalized', keepsAcronyms: true },
  { id: 'snake_case', title: 'snake_case', separator: '_', first: 'lower', rest: 'lower', keepsAcronyms: false },
  { id: 'SCREAMING_SNAKE_CASE', title: 'SCREAMING_SNAKE_CASE', separator: '_', first: 'upper', rest: 'upper', keepsAcronyms: false },
  { id: 'kebab-case', title: 'kebab-case', separator: '-', first: 'lower', rest: 'lower', keepsAcronyms: false },
  { id: 'KEBAB-UPPERCASE', title: 'KEBAB-UPPERCASE', separator: '-', first: 'upper', rest: 'upper', keepsAcronyms: false },
  { id: 'dot.case', title: 'dot.case', separator: '.', first: 'lower', rest: 'lower', keepsAcronyms: false },
  { id: 'words lowercase', title: 'words lowercase', separator: ' ', first: 'lower', rest: 'lower', keepsAcronyms: false },
  { id: 'First word capitalized', title: 'First word capitalized', separator: ' ', first: 'capitalized', rest: 'lower', keepsAcronyms: false },
  { id: 'Words Capitalized', title: 'Words Capitalized', separator: ' ', first: 'capitalized', rest: 'capitalized', keepsAcronyms: false },
  { id: 'Capitalized_Snake_Case', title: 'Capitalized_Snake_Case', separator: '_', first: 'capitalized', rest: 'capitalized', keepsAcronyms: false },
  { id: 'Spring Boot System Env Variable', title: 'Spring Boot System Env Variable', separator: '_', first: 'upper', rest: 'upper', keepsAcronyms: false },
] as const satisfies readonly CaseFormat[];

export type CaseFormatId = (typeof CASE_FORMATS)[number]['id'];

const MIN_ACRONYM_LENGTH = 2; // a single capital is just a capitalized letter, not an acronym

export function isAcronym(word: string): boolean {
  const letters = Array.from(word);
  const isAllCapitals = word === word.toUpperCase() && word !== word.toLowerCase();
  return letters.length >= MIN_ACRONYM_LENGTH && isAllCapitals;
}

function capitalize(word: string): string {
  const [head = '', ...tail] = Array.from(word.toLowerCase());
  return head.toUpperCase() + tail.join('');
}

function applyCasing(word: string, casing: WordCasing): string {
  if (casing === 'upper') return word.toUpperCase();
  if (casing === 'lower') return word.toLowerCase();
  return capitalize(word);
}

export function renderWords(words: readonly string[], format: CaseFormat, acronyms: AcronymMode): string {
  const rendered = words.map((word, index) => {
    const isFirst = index === 0;
    const keepAsIs = acronyms === 'preserve' && format.keepsAcronyms && !isFirst && isAcronym(word);
    return keepAsIs ? word : applyCasing(word, isFirst ? format.first : format.rest);
  });
  return rendered.join(format.separator);
}

export function findFormat(id: string): CaseFormat | undefined {
  return CASE_FORMATS.find((format) => format.id === id);
}

/** The order documented for the "Switch case" command; users can override it via `case.cycle`. */
export const DEFAULT_CASE_CYCLE: readonly CaseFormatId[] = [
  'camelCase',
  'kebab-case',
  'KEBAB-UPPERCASE',
  'snake_case',
  'SCREAMING_SNAKE_CASE',
  'dot.case',
  'words lowercase',
  'First word capitalized',
  'Words Capitalized',
  'PascalCase',
];
