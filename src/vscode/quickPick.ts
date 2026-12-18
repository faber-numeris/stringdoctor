// Grouped Quick Pick menu with Recently Used items at the top and fuzzy filtering.
// Example: pickCommand({ recentIds, customActions }) -> { id: 'case.switch', title: 'Switch case' }.
import * as vscode from 'vscode';
import { COMMAND_INDEX } from '../generated/commandIndex';
import { GROUPS } from './catalog';
import type { CustomCaseAction } from './settings';

export interface MenuItem extends vscode.QuickPickItem {
  readonly commandId?: string;
  readonly customCycle?: readonly string[];
}

export interface MenuOptions {
  readonly recentIds: readonly string[];
  readonly customActions: readonly CustomCaseAction[];
}

interface ItemInput {
  readonly id: string;
  readonly title: string;
  readonly groupTitle: string;
  readonly customCycle?: readonly string[];
}

function toMenuItem(input: ItemInput): MenuItem {
  const base: MenuItem = { label: input.title, description: input.groupTitle, commandId: input.id };
  return input.customCycle === undefined ? base : { ...base, customCycle: input.customCycle };
}

function allCommandItems(customActions: readonly CustomCaseAction[]): Map<string, MenuItem> {
  const items = new Map<string, MenuItem>();
  const groupTitles = new Map(GROUPS.map((group) => [group.key, group.title]));
  for (const command of COMMAND_INDEX) {
    if (command.group === 'menu') continue;
    const groupTitle = groupTitles.get(command.group) ?? command.group;
    items.set(command.id, toMenuItem({ id: command.id, title: command.title, groupTitle }));
  }
  for (const action of customActions) {
    const id = `case.custom.${action.id}`;
    items.set(id, toMenuItem({ id, title: action.title, groupTitle: 'Switch case', customCycle: action.cycle }));
  }
  return items;
}

function recentSection(recentIds: readonly string[], byId: ReadonlyMap<string, MenuItem>): MenuItem[] {
  const entries = recentIds.flatMap((id) => byId.get(id) ?? []);
  if (entries.length === 0) return [];
  return [{ label: 'Recently Used', kind: vscode.QuickPickItemKind.Separator }, ...entries];
}

function groupSections(byId: ReadonlyMap<string, MenuItem>): MenuItem[] {
  const items: MenuItem[] = [];
  for (const group of GROUPS) {
    const members = [...byId.values()].filter((item) => item.description === group.title);
    if (members.length === 0) continue;
    items.push({ label: group.title, kind: vscode.QuickPickItemKind.Separator }, ...members);
  }
  return items;
}

export async function pickCommand(options: MenuOptions): Promise<MenuItem | undefined> {
  const byId = allCommandItems(options.customActions);
  const items = [...recentSection(options.recentIds, byId), ...groupSections(byId)];
  return vscode.window.showQuickPick(items, { placeHolder: 'Select a StringDoctor action', matchOnDescription: true });
}
