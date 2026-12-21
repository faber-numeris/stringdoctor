// Parses a user pattern: plain text, or /regex/flags, into a line matcher.
// Example: compileMatcher('/^a.*z$/i', 'caseSensitive') matches "AbcZ"; compileMatcher('foo', 'ignoreCase') matches "FOO".
// Edge cases: invalid regex -> err with the engine message; g/y flags are dropped (they make test() stateful).
import { err, ok, type Result } from '../result';

export type CaseMode = 'caseSensitive' | 'ignoreCase';
export type LineMatcher = (line: string) => boolean;

const REGEX_LITERAL = /^\/(.+)\/([a-z]*)$/su;
const STATEFUL_FLAGS = /[gy]/gu;
const matcherCache = new Map<string, Result<LineMatcher>>();

function compileRegex(source: string, flags: string): Result<LineMatcher> {
  try {
    const regex = new RegExp(source, flags.replace(STATEFUL_FLAGS, ''));
    return ok((line) => regex.test(line));
  } catch (error) {
    return err(error instanceof Error ? error.message : 'Invalid regular expression');
  }
}

function compilePlainText(text: string, mode: CaseMode): LineMatcher {
  if (mode === 'caseSensitive') {return (line) => line.includes(text);}
  const lowered = text.toLowerCase();
  return (line) => line.toLowerCase().includes(lowered);
}

function build(spec: string, mode: CaseMode): Result<LineMatcher> {
  const literal = REGEX_LITERAL.exec(spec);
  const [, source, flags = ''] = literal ?? [];
  if (literal === null || source === undefined) {return ok(compilePlainText(spec, mode));}
  const withCase = mode === 'ignoreCase' && !flags.includes('i') ? `${flags}i` : flags;
  return compileRegex(source, withCase);
}

export function compileMatcher(spec: string, mode: CaseMode): Result<LineMatcher> {
  const cacheKey = `${mode}\u0000${spec}`;
  const cached = matcherCache.get(cacheKey);
  if (cached !== undefined) {return cached;}
  const built = build(spec, mode);
  matcherCache.set(cacheKey, built);
  return built;
}

/** For live input validation: returns the problem text, or undefined when the pattern is usable. */
export function validatePattern(spec: string): string | undefined {
  const compiled = compileMatcher(spec, 'caseSensitive');
  return compiled.ok ? undefined : compiled.error;
}
