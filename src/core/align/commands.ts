// Command table for the "align" group.
// Example: 'align.carets' pads lines so all carets share one column; 'align.table' formats delimited rows.
// Edge cases: table inputs come from args (separator, alignment, sortColumn); invalid values are reported.
import { type Command, type CommandRun, failAll, type InputSpec, perText, perTextPure, succeedAll } from '../command';
import { err, ok, type Result } from '../result';
import { createComparator } from '../sort/comparators';
import { alignAtKeys, alignLines } from './textAlign';
import { formatTable, type CellAlignment } from './table';

const SEPARATOR_INPUT: InputSpec = { name: 'separator', prompt: 'Separator (, ; | tab space or custom)', kind: 'text', defaultValue: ',' };
const ALIGNMENT_INPUT: InputSpec = { name: 'alignment', prompt: 'Cell alignment (left, right, center)', kind: 'text', defaultValue: 'left' };
const SORT_INPUT: InputSpec = { name: 'sortColumn', prompt: 'Sort by column number (blank for none)', kind: 'number', defaultValue: '' };
const NAMED_SEPARATORS: Readonly<Record<string, string>> = { tab: '\t', space: ' ' };

function parseAlignment(raw: string): Result<CellAlignment> {
  if (raw === 'left' || raw === 'right' || raw === 'center') {return ok(raw);}
  return err(`Alignment must be left, right or center: ${raw}`);
}

function parseSortColumn(raw: string): Result<number | undefined> {
  if (raw.trim() === '') {return ok(undefined);}
  const column = Number(raw);
  return Number.isInteger(column) && column > 0 ? ok(column) : err(`Sort column must be a positive integer: ${raw}`);
}

const tableRun: CommandRun = perText((text, context) => {
  const alignment = parseAlignment(context.args['alignment'] ?? 'left');
  const sortColumn = parseSortColumn(context.args['sortColumn'] ?? '');
  if (!alignment.ok) {return alignment;}
  if (!sortColumn.ok) {return sortColumn;}
  const raw = context.args['separator'] ?? ',';
  const separator = NAMED_SEPARATORS[raw] ?? raw;
  if (separator === '') {return err('Separator must not be empty');}
  const compare = createComparator(context.settings);
  return ok(formatTable(text, { separator, alignment: alignment.value, sortColumn: sortColumn.value, compare }));
});

const caretsRun: CommandRun = (input, context) => {
  if (context.keys === undefined) {return failAll(input.length, 'Place a caret or selection on each line to align');}
  return succeedAll(alignAtKeys(input, context.keys, { tabSize: context.tabSize }));
};

function textAlign(id: string, title: string, alignment: CellAlignment): Command {
  return { id: `align.${id}`, title, group: 'align', scope: 'document', run: perTextPure((text) => alignLines(text, alignment)) };
}

export const ALIGN_COMMANDS: readonly Command[] = [
  { id: 'align.carets', title: 'Align carets in a column', group: 'align', scope: 'subselection', run: caretsRun },
  { id: 'align.table', title: 'Format to columns / table', group: 'align', scope: 'document', run: tableRun, inputs: [SEPARATOR_INPUT, ALIGNMENT_INPUT, SORT_INPUT] },
  textAlign('textLeft', 'Align text left', 'left'),
  textAlign('textCenter', 'Align text center', 'center'),
  textAlign('textRight', 'Align text right', 'right'),
];
