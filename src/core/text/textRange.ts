// Reads text out of a line source and finds words / quoted strings around a caret.
// Example: wordRangeAt('foo-bar baz', 2) -> [0, 7); textOfRange(source, range) joins lines with '\n'.
// Edge cases: words use \p{L}\p{N}_$- so kebab-case and $vars count; astral letters are handled by code point.
import { position, type Position, type Range } from './positions';

export interface LineSource {
  readonly lineCount: number;
  readonly lineAt: (line: number) => string;
}

export interface Span {
  readonly start: number;
  readonly end: number;
}

const WORD_CHAR = /^[\p{L}\p{N}_$-]$/u;
const QUOTES = new Set(['"', "'", '`']);
const LOW_SURROGATE_MIN = 0xdc00;
const LOW_SURROGATE_MAX = 0xdfff;

export function textOfRange(source: LineSource, target: Range): string {
  const { start, end } = target;
  if (start.line === end.line) {return source.lineAt(start.line).slice(start.character, end.character);}
  const parts = [source.lineAt(start.line).slice(start.character)];
  for (let line = start.line + 1; line < end.line; line += 1) {parts.push(source.lineAt(line));}
  parts.push(source.lineAt(end.line).slice(0, end.character));
  return parts.join('\n');
}

export function fullLineRange(source: LineSource, firstLine: number, lastLine: number): Range {
  return { start: position(firstLine, 0), end: position(lastLine, source.lineAt(lastLine).length) };
}

function charBefore(line: string, index: number): string {
  const code = line.charCodeAt(index - 1);
  const isLowSurrogate = code >= LOW_SURROGATE_MIN && code <= LOW_SURROGATE_MAX && index >= 2;
  return line.slice(isLowSurrogate ? index - 2 : index - 1, index);
}

function charAfter(line: string, index: number): string {
  return String.fromCodePoint(line.codePointAt(index) ?? 0);
}

function scanLeft(line: string, from: number): number {
  let index = from;
  while (index > 0 && WORD_CHAR.test(charBefore(line, index))) {index -= charBefore(line, index).length;}
  return index;
}

function scanRight(line: string, from: number): number {
  let index = from;
  while (index < line.length && WORD_CHAR.test(charAfter(line, index))) {index += charAfter(line, index).length;}
  return index;
}

export function wordSpanAt(line: string, character: number): Span | undefined {
  const start = scanLeft(line, character);
  const end = scanRight(line, character);
  return end > start ? { start, end } : undefined;
}

/** Spans of quoted strings on one line, quotes included; backslash escapes are honored. */
export function quotedSpans(line: string): Span[] {
  const spans: Span[] = [];
  let open: { quote: string; start: number } | undefined;
  for (let index = 0; index < line.length; index += 1) {
    const char = line.charAt(index);
    if (char === '\\') {index += 1;}
    else if (open === undefined && QUOTES.has(char)) {open = { quote: char, start: index };}
    else if (open?.quote === char) {
      spans.push({ start: open.start, end: index + 1 });
      open = undefined;
    }
  }
  return spans;
}

export function quotedSpanAt(line: string, character: number): Span | undefined {
  return quotedSpans(line).find((span) => span.start <= character && character <= span.end);
}

export function spanToRange(line: number, span: Span): Range {
  const start: Position = position(line, span.start);
  return { start, end: position(line, span.end) };
}
