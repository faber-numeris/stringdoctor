// Line reflow (word-wrap preserving comment prefixes) and per-line prefix/suffix utilities.
// Example: reflowLines('// very long comment line', 20) -> '// very long\n// comment line'.
// Edge cases: keeps blank/comment-only lines as paragraph breaks; words wider than limit stay intact.
import { err, ok, type Result } from '../../result';

const DEFAULT_WRAP_WIDTH = 80;
const MIN_WRAP_WIDTH = 10;
const MAX_WRAP_WIDTH = 1000;
const COMMENT_PREFIX_RE = /^([ \t]*(?:\/\/|--|\*|#)[ \t]*|[ \t]+)(.*)$/;

interface CommentLine {
  readonly prefix: string;
  readonly body: string;
}

function splitCommentPrefix(line: string): CommentLine {
  const match = COMMENT_PREFIX_RE.exec(line);
  if (match === null) {return { prefix: '', body: line };}
  return { prefix: match[1] ?? '', body: match[2] ?? '' };
}

function wrapWords(prefix: string, words: readonly string[], width: number): string[] {
  const lines: string[] = [];
  let current = prefix;
  for (const word of words) {
    const isLineStart = current === prefix;
    const candidate = isLineStart ? `${prefix}${word}` : `${current} ${word}`;
    if (!isLineStart && candidate.length > width) {
      lines.push(current.trimEnd());
      current = `${prefix}${word}`;
    } else {
      current = candidate;
    }
  }
  if (current.length > prefix.length) {lines.push(current.trimEnd());}
  return lines;
}

interface ReflowState {
  prefix: string;
  readonly words: string[];
  readonly width: number;
}

function flushParagraph(out: string[], state: ReflowState): void {
  if (state.words.length === 0) {return;}
  out.push(...wrapWords(state.prefix, state.words, state.width));
  state.words.length = 0;
}

function pushReflowLine(rawLine: string, out: string[], state: ReflowState): void {
  const { prefix, body } = splitCommentPrefix(rawLine);
  const words = body.trim().split(/\s+/).filter((word) => word.length > 0);
  if (words.length === 0) {
    flushParagraph(out, state);
    out.push(rawLine.trimEnd());
    return;
  }
  if (state.words.length > 0 && prefix !== state.prefix) {flushParagraph(out, state);}
  state.prefix = prefix;
  state.words.push(...words);
}

export function reflowLines(text: string, width = DEFAULT_WRAP_WIDTH): Result<string> {
  if (!Number.isInteger(width) || width < MIN_WRAP_WIDTH || width > MAX_WRAP_WIDTH) {
    return err(`Width must be an integer between ${String(MIN_WRAP_WIDTH)} and ${String(MAX_WRAP_WIDTH)}`);
  }
  const out: string[] = [];
  const state: ReflowState = { prefix: '', words: [], width };
  for (const rawLine of text.split('\n')) {pushReflowLine(rawLine, out, state);}
  flushParagraph(out, state);
  return ok(out.join('\n'));
}

export function affixLines(text: string, prefix: string, suffix: string): string {
  return text.split('\n').map((line) => `${prefix}${line}${suffix}`).join('\n');
}
