// Grouped Quick Pick menu with Recently Used items at the top and fuzzy filtering.
// Example: pickCommand({ recentIds, customActions, recipes }) -> { commandId, ... }.
import * as vscode from 'vscode';
import { BUILTIN_RECIPES } from '../core/recipes/builtins';
import type { Recipe } from '../core/recipes/types';
import { COMMAND_INDEX } from '../generated/commandIndex';
import { GROUPS } from './catalog';
import type { CustomCaseAction } from './settings';

export interface MenuItem extends vscode.QuickPickItem {
  readonly commandId?: string;
  readonly customCycle?: readonly string[];
  readonly recipe?: Recipe;
}

export interface MenuOptions {
  readonly recentIds: readonly string[];
  readonly customActions: readonly CustomCaseAction[];
  readonly recipes: readonly Recipe[];
}

interface ItemInput {
  readonly id: string;
  readonly title: string;
  readonly groupTitle: string;
  readonly customCycle?: readonly string[];
  readonly recipe?: Recipe;
}

function toMenuItem(input: ItemInput): MenuItem {
  return {
    label: input.title,
    description: input.groupTitle,
    commandId: input.id,
    ...(input.customCycle === undefined ? {} : { customCycle: input.customCycle }),
    ...(input.recipe === undefined ? {} : { recipe: input.recipe }),
  };
}

function allCommandItems(options: MenuOptions): Map<string, MenuItem> {
  const items = new Map<string, MenuItem>();
  const groupTitles = new Map(GROUPS.map((group) => [group.key, group.title]));
  for (const command of COMMAND_INDEX) {
    if (command.group === 'menu') {continue;}
    const groupTitle = groupTitles.get(command.group) ?? command.group;
    items.set(command.id, toMenuItem({ id: command.id, title: command.title, groupTitle }));
  }
  for (const action of options.customActions) {
    const id = `case.custom.${action.id}`;
    items.set(id, toMenuItem({ id, title: action.title, groupTitle: 'Switch case', customCycle: action.cycle }));
  }
  for (const recipe of [...BUILTIN_RECIPES, ...options.recipes]) {
    const id = `recipes.run.${recipe.id}`;
    items.set(id, toMenuItem({ id, title: recipe.title, groupTitle: 'Recipes', recipe }));
  }
  return items;
}

function recentSection(recentIds: readonly string[], byId: ReadonlyMap<string, MenuItem>): MenuItem[] {
  const entries = recentIds.flatMap((id) => byId.get(id) ?? []);
  if (entries.length === 0) {return [];}
  return [{ label: 'Recently Used', kind: vscode.QuickPickItemKind.Separator }, ...entries];
}

function groupSections(byId: ReadonlyMap<string, MenuItem>): MenuItem[] {
  const items: MenuItem[] = [];
  for (const group of GROUPS) {
    const members = [...byId.values()].filter((item) => item.description === group.title);
    if (members.length === 0) {continue;}
    items.push({ label: group.title, kind: vscode.QuickPickItemKind.Separator }, ...members);
  }
  return items;
}

export async function pickCommand(options: MenuOptions): Promise<MenuItem | undefined> {
  const byId = allCommandItems(options);
  const items = [...recentSection(options.recentIds, byId), ...groupSections(byId)];
  return vscode.window.showQuickPick(items, { placeHolder: 'Select a StringDoctor action', matchOnDescription: true });
}
