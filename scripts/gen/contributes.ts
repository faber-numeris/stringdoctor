// Builds package.json `contributes` and package.nls.json from the command list and settings schema.
// Example: buildContributes(commands) -> { commands, menus, submenus, keybindings, configuration }.
import { COMMAND_PREFIX, GROUPS } from '../../src/vscode/catalog';
import { SETTINGS } from '../../src/vscode/settingsSchema';
import type { IndexedCommand } from './collect';

const EDITABLE = 'editorTextFocus && !editorReadonly';
const MAIN_SUBMENU = 'stringdoctor.submenu';

export type NlsStrings = Record<string, string>;

function commandContributions(commands: readonly IndexedCommand[]): unknown[] {
  return commands.map((command) => ({
    command: COMMAND_PREFIX + command.id,
    title: `%${COMMAND_PREFIX}${command.id}.title%`,
    category: '%stringdoctor.category%',
  }));
}

function submenuContributions(): unknown[] {
  const groups = GROUPS.map((group) => ({ id: `${MAIN_SUBMENU}.${group.key}`, label: `%stringdoctor.group.${group.key}%` }));
  return [{ id: MAIN_SUBMENU, label: '%stringdoctor.submenu.title%' }, ...groups];
}

function menuContributions(commands: readonly IndexedCommand[]): Record<string, unknown[]> {
  const menus: Record<string, unknown[]> = {
    'editor/context': [{ submenu: MAIN_SUBMENU, group: '9_stringdoctor', when: `config.stringdoctor.ui.contextMenu && ${EDITABLE}` }],
    [MAIN_SUBMENU]: GROUPS.map((group, index) => ({ submenu: `${MAIN_SUBMENU}.${group.key}`, group: `1_groups@${String(index)}` })),
  };
  for (const group of GROUPS) {
    const members = commands.filter((command) => command.group === group.key);
    menus[`${MAIN_SUBMENU}.${group.key}`] = members.map((command, index) => ({
      command: COMMAND_PREFIX + command.id, group: `1_commands@${String(index)}`,
    }));
  }
  return menus;
}

function keybindingContributions(): unknown[] {
  return [
    { command: `${COMMAND_PREFIX}menu.open`, key: 'alt+m', when: EDITABLE },
    { command: `${COMMAND_PREFIX}menu.repeatLast`, key: 'alt+shift+m', when: EDITABLE },
  ];
}

function configurationContribution(): unknown {
  const properties = Object.fromEntries(
    SETTINGS.map((setting) => [
      `stringdoctor.${setting.key}`,
      { ...setting.schema, markdownDescription: `%stringdoctor.config.${setting.key}.description%` },
    ]),
  );
  return { title: 'StringDoctor', properties };
}

export function buildContributes(commands: readonly IndexedCommand[]): Record<string, unknown> {
  return {
    commands: commandContributions(commands),
    submenus: submenuContributions(),
    menus: menuContributions(commands),
    keybindings: keybindingContributions(),
    configuration: configurationContribution(),
  };
}

export function buildNls(commands: readonly IndexedCommand[]): NlsStrings {
  const strings: NlsStrings = { 'stringdoctor.category': 'StringDoctor', 'stringdoctor.submenu.title': 'StringDoctor' };
  for (const group of GROUPS) strings[`stringdoctor.group.${group.key}`] = group.title;
  for (const command of commands) strings[`${COMMAND_PREFIX}${command.id}.title`] = command.title;
  for (const setting of SETTINGS) strings[`stringdoctor.config.${setting.key}.description`] = setting.description;
  return strings;
}
