// Editor-independent positions and ranges (line + UTF-16 character), mirroring VS Code's model.
// Example: advance(position(1, 4), 'a\nbc') -> position(2, 2).
// Edge cases: lines are 0-based; characters count UTF-16 units; ranges are always start <= end.
import { toLineNumber, type LineNumber } from './brand';

export interface Position {
  readonly line: LineNumber;
  readonly character: number;
}

export interface Range {
  readonly start: Position;
  readonly end: Position;
}

export function position(line: number, character: number): Position {
  return { line: toLineNumber(line), character };
}

export function comparePositions(left: Position, right: Position): number {
  return left.line === right.line ? left.character - right.character : left.line - right.line;
}

export function isEmptyRange(value: Range): boolean {
  return comparePositions(value.start, value.end) === 0;
}

/** Position reached after inserting `text` at `start`. */
export function advance(start: Position, text: string): Position {
  const lines = text.split('\n');
  const lastLine = lines.at(-1) ?? '';
  if (lines.length === 1) {return position(start.line, start.character + lastLine.length);}
  return position(start.line + lines.length - 1, lastLine.length);
}
