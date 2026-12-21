// Plans one atomic edit set from targets + command outcomes: minimal edits, skipped counts, restored selections.
// Example: 3 targets, one failing -> 2 edits, summary { total: 3, skipped: 1, reasons: ['...'] }.
// Edge cases: unchanged targets are not edits; subselection deletions remove the whole line including its EOL.
import type { Outcome } from '../command';
import { mapRange, type PlannedEdit } from './mapPositions';
import { minimalEdit } from './minimalEdit';
import { advance, comparePositions, position, type Position, type Range } from './positions';
import type { Target } from './targets';
import type { LineSource } from './textRange';

export interface PlanSummary {
  readonly total: number;
  readonly skipped: number;
  readonly reasons: readonly string[];
}

export interface EditPlan {
  readonly edits: readonly PlannedEdit[];
  readonly selections: readonly Range[];
  readonly summary: PlanSummary;
}

interface Applied {
  readonly target: Target;
  readonly edit: PlannedEdit;
  readonly newText: string;
}

function deletionRange(line: number, source: LineSource): Range {
  if (line + 1 < source.lineCount) {return { start: position(line, 0), end: position(line + 1, 0) };}
  const previousEnd = line > 0 ? position(line - 1, source.lineAt(line - 1).length) : position(0, 0);
  return { start: previousEnd, end: position(line, source.lineAt(line).length) };
}

function editFor(target: Target, outcomeText: string, source: LineSource): PlannedEdit | undefined {
  const deletesLine = target.key !== undefined && outcomeText === '' && target.text !== '';
  if (deletesLine) {return { range: deletionRange(target.range.start.line, source), newText: '' };}
  return minimalEdit(target.range.start, target.text, outcomeText);
}

function collectApplied(targets: readonly Target[], outcomes: readonly Outcome[], source: LineSource): Applied[] {
  return targets.flatMap((target, index) => {
    const outcome = outcomes[index];
    if (outcome === undefined || !outcome.ok) {return [];}
    const edit = editFor(target, outcome.value, source);
    return edit === undefined ? [] : [{ target, edit, newText: outcome.value }];
  });
}

function summarize(outcomes: readonly Outcome[]): PlanSummary {
  const errors = outcomes.flatMap((outcome) => (outcome.ok ? [] : [outcome.error]));
  return { total: outcomes.length, skipped: errors.length, reasons: [...new Set(errors)] };
}

function selectionAfter(selection: Range, applied: readonly Applied[], edits: readonly PlannedEdit[]): Range {
  const word = applied.find(({ target }) => target.origin === 'word' && contains(target.range, selection));
  if (word === undefined) {return mapRange(selection, edits);}
  const start: Position = mapRange({ start: word.target.range.start, end: word.target.range.start }, edits).start;
  return { start, end: advance(start, word.newText) };
}

function contains(outer: Range, inner: Range): boolean {
  return comparePositions(outer.start, inner.start) <= 0 && comparePositions(inner.end, outer.end) <= 0;
}

export interface PlanInput {
  readonly targets: readonly Target[];
  readonly outcomes: readonly Outcome[];
  readonly source: LineSource;
  readonly selections: readonly Range[];
}

export function planEdits(input: PlanInput): EditPlan {
  const { targets, outcomes, source, selections } = input;
  const applied = collectApplied(targets, outcomes, source);
  const edits = applied.map((entry) => entry.edit);
  return {
    edits,
    selections: selections.map((selection) => selectionAfter(selection, applied, edits)),
    summary: summarize(outcomes),
  };
}

export function describeSummary(summary: PlanSummary): string | undefined {
  if (summary.skipped === 0) {return undefined;}
  return `${String(summary.skipped)} of ${String(summary.total)} selections skipped: ${summary.reasons.join('; ')}`;
}
