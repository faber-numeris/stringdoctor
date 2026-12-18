// Test-only fake editor: a text split into lines, selections written as [l:c-l:c], and edit application.
import type { Outcome } from '../src/core/command';
import { planEdits, type EditPlan } from '../src/core/text/editPlan';
import type { PlannedEdit } from '../src/core/text/mapPositions';
import { position, type Position, type Range } from '../src/core/text/positions';
import { resolveTargets, type ResolveOptions } from '../src/core/text/targets';
import type { LineSource } from '../src/core/text/textRange';

export function sourceOf(text: string): LineSource {
  const lines = text.split('\n');
  return { lineCount: lines.length, lineAt: (line) => lines[line] ?? '' };
}

export function sel(start: readonly [number, number], end: readonly [number, number] = start): Range {
  return { start: position(start[0], start[1]), end: position(end[0], end[1]) };
}

function offsetOf(text: string, point: Position): number {
  const lines = text.split('\n');
  const before = lines.slice(0, point.line).reduce((total, line) => total + line.length + 1, 0);
  return before + point.character;
}

function applyEdits(text: string, edits: readonly PlannedEdit[]): string {
  const ordered = [...edits].sort((left, right) => offsetOf(text, right.range.start) - offsetOf(text, left.range.start));
  return ordered.reduce(
    (current, edit) => current.slice(0, offsetOf(text, edit.range.start)) + edit.newText + current.slice(offsetOf(text, edit.range.end)),
    text,
  );
}

export function textBetween(text: string, range: Range): string {
  return text.slice(offsetOf(text, range.start), offsetOf(text, range.end));
}

type Transform = (texts: readonly string[]) => readonly Outcome[];

export interface SimulateInput {
  readonly text: string;
  readonly selections: readonly Range[];
  readonly options: ResolveOptions;
  readonly transform: Transform;
}

/** Resolves targets, runs `transform` on their texts, plans and applies the edits. */
export function simulate(input: SimulateInput): { text: string; plan: EditPlan } {
  const source = sourceOf(input.text);
  const targets = resolveTargets(input.selections, source, input.options);
  const outcomes = input.transform(targets.map((target) => target.text));
  const plan = planEdits({ targets, outcomes, source, selections: input.selections });
  return { text: applyEdits(input.text, plan.edits), plan };
}
