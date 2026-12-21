// Pure helpers for Phase 2 multi-cursor commands: paste-per-cursor, regex match spans, line numbers.
// Example: distributeLines('a\nb', 3) -> ['a', 'b', 'a']; formatSequenceNumber(7, '{n:03}') -> '007'.
import { err, ok, type Result } from '../result';
import type { Span } from '../text/textRange';

const REGEX_LITERAL = /^\/(.+)\/([a-z]*)$/su;
const PLACEHOLDER_PATTERN = /\{n(?::0*(\d+))?\}/gu;
const DECIMAL_RADIX = 10;

export function distributeLines(clipboardText: string, cursorCount: number): string[] {
  if (cursorCount <= 0) {return [];}
  const normalized = clipboardText.replace(/\r\n?/gu, '\n');
  const trimmed = normalized.endsWith('\n') ? normalized.slice(0, -1) : normalized;
  const lines = trimmed.split('\n');
  return Array.from({ length: cursorCount }, (_, index) => lines[index % lines.length] ?? '');
}

function parsePatternParts(patternText: string): { readonly source: string; readonly flags: string } {
  const literal = REGEX_LITERAL.exec(patternText);
  const source = literal?.[1] ?? patternText;
  const rawFlags = literal?.[2] ?? '';
  return { source, flags: rawFlags.includes('g') ? rawFlags : `${rawFlags}g` };
}

function compileGlobalRegex(patternText: string): Result<RegExp> {
  if (patternText === '') {return err('Pattern must not be empty');}
  const { source, flags } = parsePatternParts(patternText);
  try {
    return ok(new RegExp(source, flags));
  } catch (error) {
    return err(error instanceof Error ? error.message : 'Invalid regular expression');
  }
}

export function findRegexSpans(text: string, patternText: string): Result<readonly Span[]> {
  const compiled = compileGlobalRegex(patternText);
  if (!compiled.ok) {return compiled;}
  const spans: Span[] = [];
  const regex = compiled.value;
  let match = regex.exec(text);
  while (match !== null) {
    if (match[0].length > 0) {spans.push({ start: match.index, end: match.index + match[0].length });}
    else {regex.lastIndex += 1;}
    match = regex.exec(text);
  }
  return ok(spans);
}

export function formatSequenceNumber(value: number, template: string): string {
  const base = template === '' ? '{n}' : template;
  return base.replace(PLACEHOLDER_PATTERN, (_whole, width?: string) => {
    const raw = String(value);
    if (width === undefined) {return raw;}
    const padWidth = Number.parseInt(width, DECIMAL_RADIX);
    const sign = value < 0 ? '-' : '';
    const digits = value < 0 ? raw.slice(1) : raw;
    return `${sign}${digits.padStart(padWidth, '0')}`;
  });
}

export interface SequenceOptions {
  readonly start: number;
  readonly step: number;
  readonly format: string;
}

export function generateNumberSequence(count: number, options: SequenceOptions): string[] {
  return Array.from({ length: Math.max(0, count) }, (_, index) =>
    formatSequenceNumber(options.start + index * options.step, options.format),
  );
}
