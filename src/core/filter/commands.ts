// Command table for the "filter" group (grep, trim, duplicates, joins, JSON minify).
// Example: 'filter.grep' keeps lines matching args.pattern; 'filter.removeDuplicates' keeps the first of each line.
// Edge cases: pattern errors fail the command once; subselection variants delete whole lines via empty output.
import {
  type Command, type CommandRun, failAll, type InputSpec, type KeyRange, type Outcome, perText, perTextPure, type RunContext, succeedAll,
} from '../command';
import { parseJson } from '../json/ast';
import { printJson } from '../json/print';
import { mapResult } from '../result';
import { overItems, splitLines } from '../text/lines';
import * as lines from './lineFilters';
import { compileMatcher, type CaseMode, type LineMatcher } from './pattern';
import * as space from './whitespace';

const PATTERN_INPUT: InputSpec = { name: 'pattern', prompt: 'Text or /regex/flags', kind: 'pattern' };
const DELIMITER_INPUT: InputSpec = { name: 'delimiter', prompt: 'Delimiter', kind: 'text', defaultValue: ',' };

function caseModeOf(context: RunContext): CaseMode {
  return context.args['ignoreCase'] === 'true' ? 'ignoreCase' : 'caseSensitive';
}

type MatcherSort = (items: readonly string[], matches: LineMatcher, context: RunContext) => readonly string[];

function patternRun(transform: MatcherSort): CommandRun {
  return (input, context): readonly Outcome[] => {
    const matcher = compileMatcher(context.args['pattern'] ?? '', caseModeOf(context));
    if (!matcher.ok) {return failAll(input.length, `Invalid pattern: ${matcher.error}`);}
    return succeedAll(overItems(input, (items) => transform(items, matcher.value, context)));
  };
}

function linesRun(transform: (items: readonly string[]) => readonly string[]): CommandRun {
  return (input) => succeedAll(overItems(input, transform));
}

function dedupeBySubselection(input: readonly string[], keys: readonly KeyRange[]): readonly string[] {
  const keyTexts = input.map((line, index) => line.slice(keys[index]?.start ?? 0, keys[index]?.end ?? line.length));
  const keep = lines.indexesToKeepByKey(keyTexts);
  return input.map((line, index) => (keep.has(index) ? line : ''));
}

const dedupeSubselectionRun: CommandRun = (input, context) => {
  if (context.keys === undefined) {return failAll(input.length, 'Select the part of each line that identifies duplicates');}
  return succeedAll(dedupeBySubselection(input, context.keys));
};

const joinRun: CommandRun = perTextPure((text, context) => {
  const { lines: items } = splitLines(text);
  return items.join(context.args['delimiter'] ?? ',');
});

const splitRun: CommandRun = perTextPure((text, context) => {
  const delimiter = context.args['delimiter'] ?? ',';
  return delimiter === '' ? text : text.split(delimiter).join('\n');
});

const minifyRun: CommandRun = perText((text) => mapResult(parseJson(text), (value) => printJson(value, '')));

type Spec = Omit<Command, 'group'>;

function define(spec: Spec): Command {
  return { ...spec, id: `filter.${spec.id}`, group: 'filter' };
}

const textTools: readonly Command[] = [
  define({ id: 'trim', title: 'Trim', scope: 'line', run: perTextPure(space.trimLines) }),
  define({ id: 'trimTrailing', title: 'Trim trailing whitespace', scope: 'line', run: perTextPure(space.trimTrailing) }),
  define({ id: 'trimLeading', title: 'Trim leading whitespace', scope: 'line', run: perTextPure(space.trimLeading) }),
  define({ id: 'collapseWhitespace', title: 'Collapse whitespace runs', scope: 'selection', run: perTextPure(space.collapseWhitespace) }),
  define({ id: 'removeSpaces', title: 'Remove all spaces', scope: 'selection', run: perTextPure(space.removeAllSpaces) }),
  define({ id: 'removeNewlines', title: 'Remove all newlines', scope: 'document', run: perTextPure(space.removeAllNewlines) }),
  define({ id: 'minifyJson', title: 'Minify JSON', scope: 'document', run: minifyRun }),
];

const lineTools: readonly Command[] = [
  define({ id: 'removeDuplicates', title: 'Remove duplicate lines', scope: 'document', run: linesRun(lines.removeDuplicates) }),
  define({ id: 'keepOnlyDuplicates', title: 'Keep only duplicate lines', scope: 'document', run: linesRun(lines.keepOnlyDuplicates) }),
  define({ id: 'removeDuplicatesBySubselection', title: 'Remove duplicates by subselection', scope: 'subselection', run: dedupeSubselectionRun }),
  define({ id: 'removeEmptyLines', title: 'Remove empty lines', scope: 'document', run: linesRun(lines.removeEmptyLines) }),
  define({ id: 'removeConsecutiveEmptyLines', title: 'Remove consecutive empty lines', scope: 'document', run: linesRun(lines.removeConsecutiveEmptyLines) }),
];

const patternTools: readonly Command[] = [
  define({ id: 'grep', title: 'Grep', scope: 'document', inputs: [PATTERN_INPUT], run: patternRun((items, matches) => lines.grepLines(items, matches)) }),
  define({ id: 'invertedGrep', title: 'Inverted grep', scope: 'document', inputs: [PATTERN_INPUT], run: patternRun((items, matches) => lines.invertedGrepLines(items, matches)) }),
  define({ id: 'groupByGrep', title: 'Group by grep', scope: 'document', inputs: [PATTERN_INPUT], run: patternRun((items, matches) => lines.groupByMatch(items, matches, '')) }),
];

const delimiterTools: readonly Command[] = [
  define({ id: 'joinByDelimiter', title: 'Join lines by delimiter', scope: 'document', inputs: [DELIMITER_INPUT], run: joinRun }),
  define({ id: 'splitByDelimiter', title: 'Split by delimiter into lines', scope: 'selection', inputs: [DELIMITER_INPUT], run: splitRun }),
];

export const FILTER_COMMANDS: readonly Command[] = [...patternTools, ...textTools, ...lineTools, ...delimiterTools];
