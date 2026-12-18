// Renders generated README sections: command table, settings table and the JetBrains migration table.
// Example: renderCommandTable(commands) -> markdown with one section per group.
import { GROUPS } from '../../src/vscode/catalog';
import { COMMAND_PREFIX } from '../../src/vscode/catalog';
import { SETTINGS } from '../../src/vscode/settingsSchema';
import type { IndexedCommand } from './collect';
import { JETBRAINS_ACTIONS } from './jetbrainsMap';

const SCOPE_HELP: Record<string, string> = {
  selection: 'each selection', quoted: 'each selection / quoted string', line: 'whole lines', document: 'lines or whole document',
  multi: 'all selections together', subselection: 'selected part of each line', adapter: 'editor',
};

function cell(text: string): string {
  return text.replaceAll('|', '\\|');
}

export function renderCommandTable(commands: readonly IndexedCommand[]): string {
  return GROUPS.map((group) => {
    const rows = commands.filter((command) => command.group === group.key).map(
      (command) => `| ${cell(command.title)} | \`${COMMAND_PREFIX}${command.id}\` | ${SCOPE_HELP[command.scope] ?? command.scope} |`,
    );
    return [`### ${group.title}`, '', '| Command | Id | Acts on |', '| --- | --- | --- |', ...rows, ''].join('\n');
  }).join('\n');
}

export function renderSettingsTable(): string {
  const rows = SETTINGS.map((setting) => {
    const defaultValue = JSON.stringify(setting.schema['default']);
    return `| \`stringdoctor.${setting.key}\` | \`${cell(defaultValue)}\` | ${cell(setting.description)} |`;
  });
  return ['| Setting | Default | Description |', '| --- | --- | --- |', ...rows, ''].join('\n');
}

export function renderMigrationTable(): string {
  const rows = JETBRAINS_ACTIONS.map(([action, id]) => `| ${cell(action)} | \`${COMMAND_PREFIX}${id}\` |`);
  return ['| JetBrains action | StringDoctor command |', '| --- | --- |', ...rows, ''].join('\n');
}
