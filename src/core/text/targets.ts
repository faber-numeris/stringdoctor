// Turns editor selections into command targets following the scope rules of the selection model.
// Example: a caret inside "fooBar" with scope 'selection' becomes the target "fooBar"; scope 'line' the whole line.
// Edge cases: overlapping line targets are merged; a selection ending at column 0 excludes that last line.
import type { CommandScope, KeyRange } from '../command';
import type { EmptySelectionBehavior } from '../settings';
import { comparePositions, isEmptyRange, position, type Range } from './positions';
import {
  fullLineRange, type LineSource, quotedSpanAt, spanToRange, textOfRange, wordSpanAt,
} from './textRange';

type TargetOrigin = 'selection' | 'word' | 'line' | 'document';

export interface Target {
  readonly range: Range;
  readonly text: string;
  readonly origin: TargetOrigin;
  /** Only for 'subselection' scope: the selected part inside the line. */
  readonly key?: KeyRange;
}

export interface ResolveOptions {
  readonly scope: CommandScope;
  readonly emptySelection: EmptySelectionBehavior;
}

function lineTarget(source: LineSource, range: Range, origin: TargetOrigin): Target {
  return { range, text: textOfRange(source, range), origin };
}

function lastLineOf(selection: Range): number {
  const endsAtLineStart = selection.end.character === 0 && selection.end.line > selection.start.line;
  return endsAtLineStart ? selection.end.line - 1 : selection.end.line;
}

function expandToLines(selection: Range, source: LineSource): Range {
  return fullLineRange(source, selection.start.line, lastLineOf(selection));
}

function mergeOverlapping(ranges: readonly Range[]): Range[] {
  const sorted = [...ranges].sort((left, right) => comparePositions(left.start, right.start));
  const merged: Range[] = [];
  for (const current of sorted) {
    const previous = merged.at(-1);
    if (previous !== undefined && previous.end.line >= current.start.line) {
      if (comparePositions(current.end, previous.end) > 0) {merged[merged.length - 1] = { start: previous.start, end: current.end };}
    } else {
      merged.push(current);
    }
  }
  return merged;
}

function emptyCaretTarget(selection: Range, source: LineSource, options: ResolveOptions): Target | undefined {
  const { line, character } = selection.start;
  const text = source.lineAt(line);
  if (options.scope === 'quoted') {
    const quoted = quotedSpanAt(text, character);
    if (quoted !== undefined) {return lineTarget(source, spanToRange(line, quoted), 'selection');}
  }
  if (options.emptySelection === 'none') {return undefined;}
  if (options.emptySelection === 'line') {return lineTarget(source, fullLineRange(source, line, line), 'line');}
  const word = wordSpanAt(text, character);
  return word === undefined ? undefined : lineTarget(source, spanToRange(line, word), 'word');
}

function selectionTargets(selections: readonly Range[], source: LineSource, options: ResolveOptions): Target[] {
  return selections.flatMap((selection) => {
    if (!isEmptyRange(selection)) {return [lineTarget(source, selection, 'selection')];}
    return emptyCaretTarget(selection, source, options) ?? [];
  });
}

function lineTargets(selections: readonly Range[], source: LineSource): Target[] {
  const ranges = mergeOverlapping(selections.map((selection) => expandToLines(selection, source)));
  return ranges.map((range) => lineTarget(source, range, 'line'));
}

function documentTargets(selections: readonly Range[], source: LineSource): Target[] {
  const nonEmpty = selections.filter((selection) => !isEmptyRange(selection));
  if (nonEmpty.length > 0) {return lineTargets(nonEmpty, source);}
  const whole = { start: position(0, 0), end: position(source.lineCount - 1, source.lineAt(source.lineCount - 1).length) };
  return [lineTarget(source, whole, 'document')];
}

function subselectionTargets(selections: readonly Range[], source: LineSource): Target[] {
  const seenLines = new Set<number>();
  const targets: Target[] = [];
  for (const selection of selections) {
    const line = selection.start.line;
    if (seenLines.has(line)) {continue;}
    seenLines.add(line);
    const text = source.lineAt(line);
    const end = selection.end.line === line ? selection.end.character : text.length;
    targets.push({ ...lineTarget(source, fullLineRange(source, line, line), 'line'), key: { start: selection.start.character, end } });
  }
  return targets;
}

export function resolveTargets(selections: readonly Range[], source: LineSource, options: ResolveOptions): Target[] {
  switch (options.scope) {
    case 'selection':
    case 'quoted':
      return selectionTargets(selections, source, options);
    case 'multi':
      return selectionTargets(selections.filter((selection) => !isEmptyRange(selection)), source, options);
    case 'line':
      return lineTargets(selections, source);
    case 'document':
      return documentTargets(selections, source);
    case 'subselection':
      return subselectionTargets(selections, source);
    case 'cursor':
      return selections.map((selection) => lineTarget(source, selection, 'selection'));
  }
}
