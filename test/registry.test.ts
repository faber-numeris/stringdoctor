import { describe, expect, it } from 'vitest';
import { collectCommands } from '../scripts/gen/collect';
import { JETBRAINS_ACTIONS } from '../scripts/gen/jetbrainsMap';
import { DEFAULT_SETTINGS } from '../src/core/settings';
import { COMMAND_INDEX } from '../src/generated/commandIndex';
import { GROUPS } from '../src/vscode/catalog';
import { SETTINGS } from '../src/vscode/settingsSchema';

const defaultOf = (key: string): unknown => SETTINGS.find((setting) => setting.key === key)?.schema['default'];

describe('command registry', () => {
  it('has unique ids and known groups', async () => {
    const commands = await collectCommands();
    const ids = commands.map((command) => command.id);
    expect(new Set(ids).size).toBe(ids.length);
    const groups = new Set([...GROUPS.map((group) => group.key), 'menu']);
    expect(commands.filter((command) => !groups.has(command.group))).toEqual([]);
  });

  it('keeps the generated index in sync with the registry', async () => {
    expect(COMMAND_INDEX).toEqual(await collectCommands());
  });

  it('maps every JetBrains action to an existing command', async () => {
    const ids = new Set((await collectCommands()).map((command) => command.id));
    const missing = JETBRAINS_ACTIONS.filter(([, id]) => !ids.has(id));
    expect(missing).toEqual([]);
  });
});

describe('settings schema', () => {
  it('matches the core defaults', () => {
    expect(defaultOf('case.cycle')).toEqual([...DEFAULT_SETTINGS.caseCycle]);
    expect(defaultOf('case.acronyms')).toBe(DEFAULT_SETTINGS.caseAcronyms);
    expect(defaultOf('sort.mode')).toBe(DEFAULT_SETTINGS.sortMode);
    expect(defaultOf('sort.locale')).toBe(DEFAULT_SETTINGS.sortLocale);
    expect(defaultOf('sort.numeric')).toBe(DEFAULT_SETTINGS.sortNumeric);
    expect(defaultOf('increment.step')).toBe(DEFAULT_SETTINGS.incrementStep);
    expect(defaultOf('increment.decimals')).toBe(DEFAULT_SETTINGS.incrementDecimals);
    expect(defaultOf('timestamp.unit')).toBe(DEFAULT_SETTINGS.timestampUnit);
    expect(defaultOf('encode.base64UrlSafe')).toBe(DEFAULT_SETTINGS.base64UrlSafe);
    expect(defaultOf('emptySelection.behavior')).toBe(DEFAULT_SETTINGS.emptySelection);
  });
});
