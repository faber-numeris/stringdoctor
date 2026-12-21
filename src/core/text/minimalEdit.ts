// Shrinks a replacement to the part that really changed (common prefix/suffix removed).
// Example: replacing "hello world" by "hello there" edits only "world" -> "there".
// Edge cases: never splits a surrogate pair; identical text yields undefined (nothing to do).
import { advance, type Position } from './positions';
import type { PlannedEdit } from './mapPositions';

const HIGH_SURROGATE_MIN = 0xd800;
const HIGH_SURROGATE_MAX = 0xdbff;
const LOW_SURROGATE_MIN = 0xdc00;
const LOW_SURROGATE_MAX = 0xdfff;

function commonPrefixLength(left: string, right: string): number {
  const limit = Math.min(left.length, right.length);
  let index = 0;
  while (index < limit && left.charCodeAt(index) === right.charCodeAt(index)) {index += 1;}
  return index;
}

function commonSuffixLength(left: string, right: string, maxLength: number): number {
  let length = 0;
  while (length < maxLength && left.charCodeAt(left.length - 1 - length) === right.charCodeAt(right.length - 1 - length)) {length += 1;}
  return length;
}

function isInRange(code: number, min: number, max: number): boolean {
  return code >= min && code <= max;
}

function safePrefix(text: string, length: number): number {
  const wouldSplitPair = length > 0 && isInRange(text.charCodeAt(length - 1), HIGH_SURROGATE_MIN, HIGH_SURROGATE_MAX);
  return wouldSplitPair ? length - 1 : length;
}

function safeSuffix(text: string, length: number): number {
  const wouldSplitPair = length > 0 && isInRange(text.charCodeAt(text.length - length), LOW_SURROGATE_MIN, LOW_SURROGATE_MAX);
  return wouldSplitPair ? length - 1 : length;
}

export function minimalEdit(start: Position, oldText: string, newText: string): PlannedEdit | undefined {
  if (oldText === newText) {return undefined;}
  const prefix = safePrefix(oldText, commonPrefixLength(oldText, newText));
  const room = Math.min(oldText.length, newText.length) - prefix;
  const suffix = safeSuffix(oldText, commonSuffixLength(oldText, newText, room));
  const editStart = advance(start, oldText.slice(0, prefix));
  const editEnd = advance(start, oldText.slice(0, oldText.length - suffix));
  return { range: { start: editStart, end: editEnd }, newText: newText.slice(prefix, newText.length - suffix) };
}
