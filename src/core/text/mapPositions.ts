// Maps positions/selections through a set of non-overlapping edits (all in original coordinates).
// Example: after inserting 2 chars at (0,1), a caret at (0,5) maps to (0,7); a caret at the insertion point moves after it.
// Edge cases: edits are folded bottom-to-top so earlier edits keep valid coordinates; a point inside a replaced range lands at its end.
import { advance, comparePositions, position, type Position, type Range } from './positions';

export interface PlannedEdit {
  readonly range: Range;
  readonly newText: string;
}

function shiftAfterEdit(point: Position, edit: PlannedEdit): Position {
  const newEnd = advance(edit.range.start, edit.newText);
  const oldEnd = edit.range.end;
  if (point.line === oldEnd.line) {return position(newEnd.line, newEnd.character + (point.character - oldEnd.character));}
  return position(point.line + (newEnd.line - oldEnd.line), point.character);
}

function mapThroughEdit(point: Position, edit: PlannedEdit): Position {
  if (comparePositions(point, edit.range.start) < 0) {return point;}
  if (comparePositions(point, edit.range.end) >= 0) {return shiftAfterEdit(point, edit);}
  const isAtStart = comparePositions(point, edit.range.start) === 0;
  return isAtStart ? point : advance(edit.range.start, edit.newText);
}

function descendingByStart(edits: readonly PlannedEdit[]): PlannedEdit[] {
  return [...edits].sort((left, right) => comparePositions(right.range.start, left.range.start));
}

export function mapPosition(point: Position, edits: readonly PlannedEdit[]): Position {
  return descendingByStart(edits).reduce(mapThroughEdit, point);
}

export function mapRange(value: Range, edits: readonly PlannedEdit[]): Range {
  return { start: mapPosition(value.start, edits), end: mapPosition(value.end, edits) };
}
