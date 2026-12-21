// Converts text between case formats and cycles/toggles between them.
// Example: convertCase('fooBar', 'snake_case') -> ok('foo_bar'); nextInCycle('fooBar', cycle) -> 'foo-bar'.
// Edge cases: leading/trailing separators are kept; text without words is returned unchanged.
import { err, ok, type Result } from '../result';
import { tokenize } from '../text/tokenizer';
import { type AcronymMode, type CaseFormat, findFormat, renderWords } from './formats';

export interface CaseOptions {
  readonly acronyms: AcronymMode;
}

export function convertCase(text: string, formatId: string, options: CaseOptions): Result<string> {
  const format = findFormat(formatId);
  if (format === undefined) {return err(`Unknown case format: ${formatId}`);}
  return ok(renderInFormat(text, format, options));
}

function renderInFormat(text: string, format: CaseFormat, options: CaseOptions): string {
  const { leading, words, trailing } = tokenize(text);
  if (words.length === 0) {return text;}
  return leading + renderWords(words, format, effectiveAcronymMode(text, options)) + trailing;
}

// In ALL-CAPS text every word is capitalized, so none of them is a meaningful acronym.
function effectiveAcronymMode(text: string, options: CaseOptions): AcronymMode {
  const hasLowercase = text !== text.toUpperCase();
  return hasLowercase ? options.acronyms : 'normalize';
}

/** A format "matches" when re-rendering the text in it changes nothing. */
function matchesFormat(text: string, format: CaseFormat, options: CaseOptions): boolean {
  return renderInFormat(text, format, options) === text;
}

function lookupFormats(ids: readonly string[]): CaseFormat[] {
  return ids.flatMap((id) => findFormat(id) ?? []);
}

export function nextInCycle(text: string, cycleIds: readonly string[], options: CaseOptions): Result<string> {
  const cycle = lookupFormats(cycleIds);
  const first = cycle[0];
  if (first === undefined) {return err('The case cycle is empty');}
  const currentIndex = cycle.findIndex((format) => matchesFormat(text, format, options));
  const next = cycle[(currentIndex + 1) % cycle.length] ?? first;
  return ok(renderInFormat(text, next, options));
}

/** Two-format ping-pong; if neither matches, go to the first. */
export function toggleCase(text: string, pair: readonly [string, string], options: CaseOptions): Result<string> {
  const [firstId, secondId] = pair;
  const first = findFormat(firstId);
  const second = findFormat(secondId);
  if (first === undefined || second === undefined) {return err(`Unknown case format in toggle: ${pair.join(', ')}`);}
  const target = matchesFormat(text, first, options) ? second : first;
  return ok(renderInFormat(text, target, options));
}
