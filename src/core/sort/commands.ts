// Command table for the "sort" group.
// Example: 'sort.caseInsensitiveAsc' on "b\nA" gives "A\nb"; with several selections each selection is an item.
// Edge cases: all sorts are stable; JSON sort reports parse errors with line/column.
import { type Command, type CommandRun, failAll, type InputSpec, perText, type RunContext, succeedAll } from '../command';
import { createSeededRandom } from '../services/seededRandom';
import type { RandomSource } from '../services/services';
import { mapLines, overItems } from '../text/lines';
import { createComparator, reverseComparator, type Comparator } from './comparators';
import { sortHierarchically } from './hierarchical';
import { sortJsonText } from './jsonSort';
import * as lines from './lineSorts';
import { sortBySubselection } from './subselection';
import { shuffleCharacters, sortTokens } from './tokens';

type LineSort = (items: readonly string[], context: RunContext) => readonly string[];

const DELIMITER_INPUT: InputSpec = { name: 'delimiter', prompt: 'Token delimiter', kind: 'text', defaultValue: ',' };
const SEED_ARG = 'seed';

function comparatorOf(context: RunContext): Comparator {
  return createComparator(context.settings);
}

function randomOf(context: RunContext): RandomSource {
  const seed = context.args[SEED_ARG];
  return seed === undefined ? context.services.random : createSeededRandom(Number(seed));
}

function lineCommand(id: string, title: string, sort: LineSort): Command {
  const run: CommandRun = (input, context) => succeedAll(overItems(input, (items) => sort(items, context)));
  return { id: `sort.${id}`, title, group: 'sort', scope: 'document', run };
}

function textCommand(id: string, title: string, run: CommandRun): Command {
  return { id: `sort.${id}`, title, group: 'sort', scope: 'document', run };
}

const subselectionRun: CommandRun = (input, context) => {
  if (context.keys === undefined) {return failAll(input.length, 'Select the part of each line to sort by');}
  return succeedAll(sortBySubselection(input, context.keys, comparatorOf(context)));
};

const tokensRun: CommandRun = perText((text, context) => {
  const delimiter = context.args['delimiter'] ?? ',';
  return { ok: true, value: sortTokens(text, delimiter, comparatorOf(context)) };
});

const hierarchicalRun: CommandRun = perText((text, context) => ({
  ok: true,
  value: mapLines(text, (items) => sortHierarchically(items, comparatorOf(context))),
}));

const jsonRun: CommandRun = perText((text, context) => sortJsonText(text, comparatorOf(context), ' '.repeat(context.tabSize)));

const shuffleCharactersRun: CommandRun = perText((text, context) => ({
  ok: true,
  value: shuffleCharacters(text, randomOf(context)),
}));

export const SORT_COMMANDS: readonly Command[] = [
  lineCommand('reverseLines', 'Reverse lines', (items) => lines.reverseLines(items)),
  lineCommand('shuffleLines', 'Shuffle lines', (items, context) => lines.shuffle(items, randomOf(context))),
  lineCommand('caseSensitiveAsc', 'Sort case-sensitive A→z', (items, context) => lines.sortPlain(items, comparatorOf(context))),
  lineCommand('caseSensitiveDesc', 'Sort case-sensitive z→A', (items, context) => lines.sortPlain(items, reverseComparator(comparatorOf(context)))),
  lineCommand('caseInsensitiveAsc', 'Sort case-insensitive A→Z', (items, context) => lines.sortCaseInsensitive(items, comparatorOf(context))),
  lineCommand('caseInsensitiveDesc', 'Sort case-insensitive Z→A', (items, context) => lines.sortCaseInsensitive(items, reverseComparator(comparatorOf(context)))),
  lineCommand('lengthAsc', 'Sort by line length ascending', (items) => lines.sortByLength(items, 'asc')),
  lineCommand('lengthDesc', 'Sort by line length descending', (items) => lines.sortByLength(items, 'desc')),
  lineCommand('hexadecimal', 'Sort hexadecimally', (items) => lines.sortHexadecimally(items)),
  { id: 'sort.bySubselection', title: 'Sort by subselection', group: 'sort', scope: 'subselection', run: subselectionRun },
  { id: 'sort.tokens', title: 'Sort tokens', group: 'sort', scope: 'selection', run: tokensRun, inputs: [DELIMITER_INPUT] },
  textCommand('hierarchical', 'Hierarchical sort', hierarchicalRun),
  { id: 'sort.shuffleCharacters', title: 'Shuffle characters', group: 'sort', scope: 'selection', run: shuffleCharactersRun },
  textCommand('json', 'Sort JSON keys', jsonRun),
];
