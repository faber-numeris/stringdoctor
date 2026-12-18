// Collects every command (core handlers + adapter-only) into one flat, serializable list.
// Example: collectCommands() -> [{ id: 'case.switch', title: 'Switch case', group: 'case', module: 'case', ... }].
import { loadCommandModule, MODULE_KEYS } from '../../src/core/registry';
import type { IndexedCommand } from '../../src/vscode/commandIndexType';
import { ADAPTER_COMMANDS } from '../../src/vscode/catalog';

export type { IndexedCommand };

export async function collectCommands(): Promise<IndexedCommand[]> {
  const core: IndexedCommand[] = [];
  for (const module of MODULE_KEYS) {
    const commands = await loadCommandModule(module);
    for (const command of commands) {
      core.push({
        id: command.id, title: command.title, group: command.group, module, scope: command.scope,
        hasInputs: command.inputs !== undefined,
      });
    }
  }
  const adapter = ADAPTER_COMMANDS.map((command): IndexedCommand => ({
    ...command, module: 'adapter', scope: 'adapter', hasInputs: false,
  }));
  return [...core, ...adapter];
}
