// Registers all generated and dynamic commands, lazy-loads core modules and tracks MRU / repeat-last.
// Example: registerAllCommands(context, runtime) registers every id from COMMAND_INDEX with zero core imports at startup.
import * as vscode from 'vscode';
import type { Command } from '../core/command';
import { loadCommandModule, type ModuleKey } from '../core/registry';
import type { HashProvider } from '../core/services/services';
import { COMMAND_INDEX } from '../generated/commandIndex';
import { COMMAND_PREFIX } from './catalog';
import type { IndexedCommand } from './commandIndexType';
import { runCoreCommand } from './runCoreCommand';
import type { RuntimeServices } from './services/runtimeServices';
import { readSettings, type CustomCaseAction } from './settings';
import type { StatusBarController } from './statusBar';

const MRU_STATE_KEY = 'stringdoctor.recentCommands';
const MAX_RECENT_COMMANDS = 8;

interface LastAction {
  readonly id: string;
  readonly title: string;
  readonly args: Readonly<Record<string, string>>;
}

const NOOP_HASH: HashProvider = {
  hashHex: () => '',
};

interface RegistryState {
  readonly context: vscode.ExtensionContext;
  readonly runtime: RuntimeServices;
  readonly statusBar: StatusBarController;
  readonly modules: Map<ModuleKey, readonly Command[]>;
  hashProvider: HashProvider | undefined;
  lastAction: LastAction | undefined;
}

function readRecent(state: vscode.Memento): readonly string[] {
  return state.get<readonly string[]>(MRU_STATE_KEY, []);
}

async function recordUsage(registry: RegistryState, action: LastAction): Promise<void> {
  registry.lastAction = action;
  registry.statusBar.showLastAction(action.title);
  const recent = [action.id, ...readRecent(registry.context.globalState).filter((id) => id !== action.id)].slice(0, MAX_RECENT_COMMANDS);
  await registry.context.globalState.update(MRU_STATE_KEY, recent);
}

async function getModuleCommands(registry: RegistryState, module: ModuleKey): Promise<readonly Command[]> {
  const cached = registry.modules.get(module);
  if (cached !== undefined) return cached;
  const loaded = await loadCommandModule(module);
  registry.modules.set(module, loaded);
  return loaded;
}

async function hashForModule(registry: RegistryState, module: ModuleKey): Promise<HashProvider> {
  if (module !== 'encode') return NOOP_HASH;
  registry.hashProvider ??= await registry.runtime.loadHashProvider();
  return registry.hashProvider;
}

async function runAdapterCommand(registry: RegistryState, id: string, title: string): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (editor === undefined) return;
  const actions = await import('./editorActions');
  if (id === 'misc.selectAllOccurrences') actions.selectAllOccurrences(editor);
  else if (id === 'misc.extendSelectionCamelHumps') actions.extendSelectionCamelHumps(editor);
  else if (id === 'misc.shrinkSelectionCamelHumps') actions.shrinkSelectionCamelHumps(editor);
  await recordUsage(registry, { id, title, args: {} });
}

async function executeIndexedCommand(
  registry: RegistryState,
  entry: IndexedCommand,
  presetArgs?: Readonly<Record<string, string>>,
): Promise<void> {
  if (entry.module === 'adapter') return runAdapterCommand(registry, entry.id, entry.title);
  const editor = vscode.window.activeTextEditor;
  if (editor === undefined) return;
  const moduleKey = entry.module as ModuleKey;
  const commands = await getModuleCommands(registry, moduleKey);
  const command = commands.find((candidate) => candidate.id === entry.id);
  if (command === undefined) return;
  const settings = readSettings();
  const hashProvider = await hashForModule(registry, moduleKey);
  const outcome = await runCoreCommand({ command, editor, settings, runtime: registry.runtime, state: registry.context.globalState, hashProvider, ...(presetArgs === undefined ? {} : { presetArgs }) });
  if (outcome.executed) await recordUsage(registry, { id: entry.id, title: entry.title, args: outcome.args });
}

async function executeCustomAction(registry: RegistryState, action: CustomCaseAction): Promise<void> {
  const switchEntry = COMMAND_INDEX.find((entry) => entry.id === 'case.switch');
  const editor = vscode.window.activeTextEditor;
  if (switchEntry === undefined || editor === undefined) return;
  const commands = await getModuleCommands(registry, 'case');
  const command = commands.find((candidate) => candidate.id === 'case.switch');
  if (command === undefined) return;
  const settings = readSettings();
  const args = { cycle: action.cycle.join(',') };
  const outcome = await runCoreCommand({ command, editor, settings, runtime: registry.runtime, state: registry.context.globalState, hashProvider: NOOP_HASH, presetArgs: args });
  if (outcome.executed) await recordUsage(registry, { id: `case.custom.${action.id}`, title: action.title, args });
}

async function handleMenuOpen(registry: RegistryState): Promise<void> {
  const { pickCommand } = await import('./quickPick');
  const settings = readSettings();
  const picked = await pickCommand({ recentIds: readRecent(registry.context.globalState), customActions: settings.customActions });
  if (picked?.commandId === undefined) return;
  if (picked.customCycle !== undefined) {
    await executeCustomAction(registry, { id: picked.commandId.replace('case.custom.', ''), title: picked.label, cycle: picked.customCycle });
    return;
  }
  const entry = COMMAND_INDEX.find((candidate) => candidate.id === picked.commandId);
  if (entry !== undefined) await executeIndexedCommand(registry, entry);
}

async function handleRepeatLast(registry: RegistryState): Promise<void> {
  const last = registry.lastAction;
  if (last === undefined) {
    void vscode.window.showInformationMessage('StringDoctor: No previous action to repeat.');
    return;
  }
  if (last.id.startsWith('case.custom.')) {
    const cycle = (last.args['cycle'] ?? '').split(',').filter((part) => part !== '');
    await executeCustomAction(registry, { id: last.id.replace('case.custom.', ''), title: last.title, cycle });
    return;
  }
  const entry = COMMAND_INDEX.find((candidate) => candidate.id === last.id);
  if (entry !== undefined) await executeIndexedCommand(registry, entry, last.args);
}

function registerCustomCommands(registry: RegistryState): vscode.Disposable[] {
  return readSettings().customActions.map((action) =>
    vscode.commands.registerCommand(`${COMMAND_PREFIX}case.custom.${action.id}`, () => executeCustomAction(registry, action)),
  );
}

export function registerCommands(context: vscode.ExtensionContext, runtime: RuntimeServices, statusBar: StatusBarController): void {
  const registry: RegistryState = { context, runtime, statusBar, modules: new Map(), hashProvider: undefined, lastAction: undefined };
  for (const entry of COMMAND_INDEX) {
    const handler = entry.id === 'menu.open'
      ? () => handleMenuOpen(registry)
      : entry.id === 'menu.repeatLast'
        ? () => handleRepeatLast(registry)
        : () => executeIndexedCommand(registry, entry);
    context.subscriptions.push(vscode.commands.registerCommand(COMMAND_PREFIX + entry.id, handler));
  }
  let customDisposables = registerCustomCommands(registry);
  const disposeCustoms = (): void => {
    for (const item of customDisposables) item.dispose();
  };
  context.subscriptions.push({ dispose: disposeCustoms });
  context.subscriptions.push(vscode.workspace.onDidChangeConfiguration((event) => {
    if (!event.affectsConfiguration('stringdoctor')) return;
    statusBar.updateVisibility(readSettings().ui.statusBar);
    disposeCustoms();
    customDisposables = registerCustomCommands(registry);
  }));
}
