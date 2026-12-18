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
];

export const ADAPTER_COMMANDS: readonly AdapterCommand[] = [
  { id: 'menu.open', title: 'Open Menu', group: 'menu' },
  { id: 'menu.repeatLast', title: 'Repeat last action', group: 'menu' },
  { id: 'misc.selectAllOccurrences', title: 'Select all occurrences for all carets', group: 'misc' },
  { id: 'misc.extendSelectionCamelHumps', title: 'Extend selection (CamelHumps)', group: 'misc' },
  { id: 'misc.shrinkSelectionCamelHumps', title: 'Shrink selection (CamelHumps)', group: 'misc' },
];

export const COMMAND_PREFIX = 'stringdoctor.';
