// Compact deterministic fake-data and lorem-ipsum generators backed by built-in wordlists.
// Example: generateFakeEmail(random) -> "claire.bennett42@example.org".
// Edge cases: count bounds checked without throwing; always uses injected RandomSource.
import { err, ok, type Result } from '../../result';
import type { RandomSource } from '../../services/services';

export type LoremMode = 'words' | 'sentences' | 'paragraphs';

const MIN_SENTENCE_WORDS = 6;
const SENTENCE_SPAN_WORDS = 6;
const MIN_PARAGRAPH_SENTENCES = 3;
const PARAGRAPH_SPAN_SENTENCES = 3;
const MAX_LOREM_COUNT = 200;
const EMAIL_NUMBER_BASE = 10;
const EMAIL_NUMBER_SPAN = 90;
const STREET_NUMBER_BASE = 100;
const STREET_NUMBER_SPAN = 899;
const ZIP_BASE = 10000;
const ZIP_SPAN = 89999;

const LOREM_WORDS = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit', 'sed', 'do',
  'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore', 'magna', 'aliqua', 'enim',
  'minim', 'veniam', 'quis', 'nostrud', 'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip',
  'commodo', 'consequat', 'duis', 'aute', 'irure', 'reprehenderit', 'voluptate', 'velit', 'esse',
  'cillum', 'fugiat', 'nulla', 'pariatur',
] as const;

const FIRST_NAMES = [
  'Ada', 'Clara', 'Elena', 'Grace', 'Hannah', 'Iris', 'Maya', 'Nora',
  'Arthur', 'David', 'Felix', 'Henry', 'Julian', 'Leo', 'Noah', 'Oliver',
] as const;

const LAST_NAMES = [
  'Bennett', 'Brooks', 'Carter', 'Diaz', 'Evans', 'Foster', 'Grant', 'Hayes',
  'Keller', 'Lin', 'Mercer', 'Patel', 'Reed', 'Sato', 'Vance', 'Wright',
] as const;

const DOMAINS = ['example.com', 'example.org', 'example.net', 'mail.test'] as const;
const STREET_NAMES = ['Cedar', 'Elm', 'Maple', 'Oak', 'Pine', 'River', 'Summit', 'Willow'] as const;
const STREET_TYPES = ['Ave', 'Blvd', 'Ln', 'Rd', 'St', 'Way'] as const;
const CITIES = ['Austin', 'Boston', 'Denver', 'Madison', 'Portland', 'Seattle'] as const;
const STATES = ['CO', 'MA', 'OR', 'TX', 'WA', 'WI'] as const;

function pick(list: readonly string[], random: RandomSource): string {
  const index = Math.floor(random.nextFloat() * list.length) % list.length;
  return list[index] ?? list[0] ?? '';
}

function randomInt(random: RandomSource, base: number, span: number): number {
  return base + (Math.floor(random.nextFloat() * span) % span);
}

function capitalizeWord(word: string): string {
  const first = word[0];
  return first === undefined ? '' : `${first.toUpperCase()}${word.slice(1)}`;
}

function buildWords(random: RandomSource, count: number): string[] {
  const words: string[] = [];
  for (let i = 0; i < count; i += 1) {words.push(pick(LOREM_WORDS, random));}
  return words;
}

function buildSentence(random: RandomSource): string {
  const length = randomInt(random, MIN_SENTENCE_WORDS, SENTENCE_SPAN_WORDS);
  const words = buildWords(random, length);
  words[0] = capitalizeWord(words[0] ?? 'lorem');
  return `${words.join(' ')}.`;
}

function buildParagraph(random: RandomSource): string {
  const sentenceCount = randomInt(random, MIN_PARAGRAPH_SENTENCES, PARAGRAPH_SPAN_SENTENCES);
  const sentences: string[] = [];
  for (let i = 0; i < sentenceCount; i += 1) {sentences.push(buildSentence(random));}
  return sentences.join(' ');
}

function buildMany(count: number, makeOne: () => string, separator: string): string {
  const items: string[] = [];
  for (let i = 0; i < count; i += 1) {items.push(makeOne());}
  return items.join(separator);
}

export function generateLorem(random: RandomSource, mode: LoremMode = 'sentences', count = 1): Result<string> {
  if (!Number.isInteger(count) || count < 1 || count > MAX_LOREM_COUNT) {
    return err(`Count must be an integer between 1 and ${String(MAX_LOREM_COUNT)}`);
  }
  if (mode === 'words') {return ok(buildWords(random, count).join(' '));}
  if (mode === 'sentences') {return ok(buildMany(count, () => buildSentence(random), ' '));}
  return ok(buildMany(count, () => buildParagraph(random), '\n\n'));
}

export function generateFakeName(random: RandomSource): string {
  return `${pick(FIRST_NAMES, random)} ${pick(LAST_NAMES, random)}`;
}

export function generateFakeEmail(random: RandomSource): string {
  const first = pick(FIRST_NAMES, random).toLowerCase();
  const last = pick(LAST_NAMES, random).toLowerCase();
  const suffix = randomInt(random, EMAIL_NUMBER_BASE, EMAIL_NUMBER_SPAN);
  return `${first}.${last}${String(suffix)}@${pick(DOMAINS, random)}`;
}

export function generateFakeAddress(random: RandomSource): string {
  const num = randomInt(random, STREET_NUMBER_BASE, STREET_NUMBER_SPAN);
  const street = `${String(num)} ${pick(STREET_NAMES, random)} ${pick(STREET_TYPES, random)}`;
  const zip = randomInt(random, ZIP_BASE, ZIP_SPAN);
  return `${street}, ${pick(CITIES, random)}, ${pick(STATES, random)} ${String(zip)}`;
}
