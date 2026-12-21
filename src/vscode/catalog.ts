// Static (vscode-free) metadata: menu groups and the commands implemented by adapters, not by core.
// Example: ADAPTER_COMMANDS lists "Open Menu" and "Repeat last action", which have no pure handler.
// Edge cases: this file is imported by scripts/gen.ts, so it must never import 'vscode'.
export interface GroupInfo {
  readonly key: string;
  readonly title: string;
}

export interface AdapterCommand {
  readonly id: string;
  readonly title: string;
  readonly group: string;
}

export const GROUPS: readonly GroupInfo[] = [
  { key: 'case', title: 'Switch case' },
  { key: 'escape', title: 'Escape / Unescape' },
  { key: 'encode', title: 'Encode / Decode' },
  { key: 'numbers', title: 'Increment / Decrement' },
  { key: 'sort', title: 'Sort' },
  { key: 'align', title: 'Align' },
  { key: 'filter', title: 'Filter / Remove / Trim / Convert' },
  { key: 'misc', title: 'Other' },
  { key: 'recipes', title: 'Recipes' },
  { key: 'cursor', title: 'Multi-cursor' },
  { key: 'convert', title: 'Converters' },
  { key: 'generate', title: 'Generators' },
  { key: 'list', title: 'List conversion' },
  { key: 'util', title: 'Utilities' },
];

export const ADAPTER_COMMANDS: readonly AdapterCommand[] = [
  { id: 'menu.open', title: 'Open Menu', group: 'menu' },
  { id: 'menu.repeatLast', title: 'Repeat last action', group: 'menu' },
  { id: 'case.switchAndRename', title: 'Switch case and rename symbol', group: 'case' },
  { id: 'case.replacePreservingCase', title: 'Replace preserving case', group: 'case' },
  { id: 'case.replacePreservingCasePreview', title: 'Replace preserving case (preview)', group: 'case' },
  { id: 'filter.grepPreview', title: 'Grep (preview)', group: 'filter' },
  { id: 'misc.selectAllOccurrences', title: 'Select all occurrences for all carets', group: 'misc' },
  { id: 'misc.extendSelectionCamelHumps', title: 'Extend selection (CamelHumps)', group: 'misc' },
  { id: 'misc.shrinkSelectionCamelHumps', title: 'Shrink selection (CamelHumps)', group: 'misc' },
  { id: 'recipes.run', title: 'Run recipe...', group: 'recipes' },
  { id: 'recipes.runPreview', title: 'Run recipe... (preview)', group: 'recipes' },
  { id: 'recipes.saveRecent', title: 'Save last N actions as recipe', group: 'recipes' },
  { id: 'recipes.export', title: 'Export recipes as JSON', group: 'recipes' },
  { id: 'recipes.import', title: 'Import recipes from JSON', group: 'recipes' },
  { id: 'cursor.pasteLines', title: 'Paste clipboard lines across cursors', group: 'cursor' },
  { id: 'cursor.splitToLines', title: 'Split selection into one cursor per line', group: 'cursor' },
  { id: 'cursor.splitByRegex', title: 'One cursor per regex match in selection', group: 'cursor' },
  { id: 'cursor.selectRegexMatches', title: 'Select all regex matches in selection', group: 'cursor' },
  { id: 'cursor.insertLineNumbers', title: 'Insert line numbers / sequence', group: 'cursor' },
];

export const COMMAND_PREFIX = 'stringdoctor.';
