// Collects every command (core handlers + extras handlers + adapter-only) into one flat, serializable list.
// Example: collectCommands() -> [{ id: 'case.switch', title: 'Switch case', group: 'case', module: 'case', ... }].
import type { Command } from '../../src/core/command';
import { EXTRAS_MODULE_KEYS, loadExtrasModule } from '../../src/core/extras/registry';
import { loadCommandModule, MODULE_KEYS } from '../../src/core/registry';
import type { IndexedCommand } from '../../src/vscode/commandIndexType';
import { ADAPTER_COMMANDS } from '../../src/vscode/catalog';

export type { IndexedCommand };

async function collectFromLoader(module: string, load: () => Promise<readonly Command[]>): Promise<IndexedCommand[]> {
  const commands = await load();
  return commands.map((command): IndexedCommand => ({
    id: command.id,
    title: command.title,
    group: command.group,
    module,
    scope: command.scope,
    hasInputs: command.inputs !== undefined,
  }));
}

export async function collectCommands(): Promise<IndexedCommand[]> {
  const core: IndexedCommand[] = [];
  for (const module of MODULE_KEYS) {
    core.push(...(await collectFromLoader(module, () => loadCommandModule(module))));
  }
  for (const module of EXTRAS_MODULE_KEYS) {
    core.push(...(await collectFromLoader(module, () => loadExtrasModule(module))));
  }
  const adapter = ADAPTER_COMMANDS.map((command): IndexedCommand => ({
    ...command, module: 'adapter', scope: 'adapter', hasInputs: false,
  }));
  return [...core, ...adapter];
}
