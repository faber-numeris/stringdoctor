// Registers all generated and dynamic commands, lazy-loads core modules and tracks MRU / repeat-last / history.
// Example: registerCommands({ context, runtime, statusBar, preview }) registers everything with minimal startup work.
import * as vscode from 'vscode';
import type { Command } from '../core/command';
import type { ExtrasModuleKey } from '../core/extras/registry';
import { BUILTIN_RECIPES } from '../core/recipes/builtins';
import type { Recipe, RecipeStep } from '../core/recipes/types';
import { loadCommandModule, type ModuleKey } from '../core/registry';
import type { HashProvider } from '../core/services/services';
import { COMMAND_INDEX } from '../generated/commandIndex';
import { COMMAND_PREFIX } from './catalog';
import type { IndexedCommand } from './commandIndexType';
import { dispatchPhase2Command, isPhase2AdapterCommand, runDynamicRecipe, type Phase2Context } from './phase2Dispatch';
import type { PreviewController } from './preview';
import { runCoreCommand } from './runCoreCommand';
import type { RuntimeServices } from './services/runtimeServices';
import { readSettings, type CustomCaseAction } from './settings';
import type { StatusBarController } from './statusBar';

const MRU_STATE_KEY = 'stringdoctor.recentCommands';
const MAX_RECENT_COMMANDS = 8;
const MAX_RECENT_STEPS = 20;

interface LastAction {
  readonly id: string;
  readonly title: string;
  readonly args: Readonly<Record<string, string>>;
}

const NOOP_HASH: HashProvider = { hashHex: () => '' };

interface RegistryState {
  readonly context: vscode.ExtensionContext;
  readonly runtime: RuntimeServices;
  readonly statusBar: StatusBarController;
  readonly preview: PreviewController;
  readonly modules: Map<string, readonly Command[]>;
  readonly recentSteps: RecipeStep[];
  hashProvider: HashProvider | undefined;
  lastAction: LastAction | undefined;
}

function readRecent(state: vscode.Memento): readonly string[] {
  return state.get<readonly string[]>(MRU_STATE_KEY, []);
}

async function recordUsage(registry: RegistryState, action: LastAction, recordStep: boolean): Promise<void> {
  registry.lastAction = action;
  registry.statusBar.showLastAction(action.title);
  if (recordStep) {
    registry.recentSteps.push({ op: action.id, ...(Object.keys(action.args).length === 0 ? {} : { args: action.args }) });
    if (registry.recentSteps.length > MAX_RECENT_STEPS) {registry.recentSteps.shift();}
  }
  const recent = [action.id, ...readRecent(registry.context.globalState).filter((id) => id !== action.id)].slice(0, MAX_RECENT_COMMANDS);
  await registry.context.globalState.update(MRU_STATE_KEY, recent);
}

async function getModuleCommands(registry: RegistryState, module: string): Promise<readonly Command[]> {
  const cached = registry.modules.get(module);
  if (cached !== undefined) {return cached;}
  const loaded = module.startsWith('extras.')
    ? await (await import('../core/extras/registry.js')).loadExtrasModule(module as ExtrasModuleKey)
    : await loadCommandModule(module as ModuleKey);
  registry.modules.set(module, loaded);
  return loaded;
}

async function hashForModule(registry: RegistryState, module: string): Promise<HashProvider> {
  if (module !== 'encode') {return NOOP_HASH;}
  registry.hashProvider ??= await registry.runtime.loadHashProvider();
  return registry.hashProvider;
}

function phase2Context(registry: RegistryState): Phase2Context {
  return {
    runtime: registry.runtime,
    preview: registry.preview,
    recentSteps: registry.recentSteps,
    runCoreById: async (id, mode) => {
      const entry = COMMAND_INDEX.find((candidate) => candidate.id === id);
      if (entry !== undefined) {await executeIndexedCommand(registry, entry, { previewMode: mode });}
    },
  };
}

async function runAdapterCommand(registry: RegistryState, id: string, title: string): Promise<void> {
  if (isPhase2AdapterCommand(id)) {
    const ran = await dispatchPhase2Command(id, phase2Context(registry));
    if (ran) {await recordUsage(registry, { id, title, args: {} }, false);}
    return;
  }
  const editor = vscode.window.activeTextEditor;
  if (editor === undefined) {return;}
  const actions = await import('./editorActions.js');
  if (id === 'misc.selectAllOccurrences') {actions.selectAllOccurrences(editor);}
  else if (id === 'misc.extendSelectionCamelHumps') {actions.extendSelectionCamelHumps(editor);}
  else if (id === 'misc.shrinkSelectionCamelHumps') {actions.shrinkSelectionCamelHumps(editor);}
  await recordUsage(registry, { id, title, args: {} }, false);
}

interface ExecuteOptions {
  readonly presetArgs?: Readonly<Record<string, string>>;
  readonly previewMode?: 'apply' | 'preview';
}

async function executeIndexedCommand(
  registry: RegistryState,
  entry: IndexedCommand,
  options: ExecuteOptions = {},
): Promise<void> {
  if (entry.module === 'adapter') {return runAdapterCommand(registry, entry.id, entry.title);}
  const editor = vscode.window.activeTextEditor;
  if (editor === undefined) {return;}
  const command = (await getModuleCommands(registry, entry.module)).find((candidate) => candidate.id === entry.id);
  if (command === undefined) {return;}
  const settings = readSettings();
  const hashProvider = await hashForModule(registry, entry.module);
  const outcome = await runCoreCommand({
    command, editor, settings, runtime: registry.runtime, state: registry.context.globalState, hashProvider,
    previewMode: options.previewMode ?? 'apply', previewController: registry.preview,
    ...(options.presetArgs === undefined ? {} : { presetArgs: options.presetArgs }),
  });
  if (outcome.executed) {await recordUsage(registry, { id: entry.id, title: entry.title, args: outcome.args }, true);}
}

async function executeCustomAction(registry: RegistryState, action: CustomCaseAction): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (editor === undefined) {return;}
  const command = (await getModuleCommands(registry, 'case')).find((candidate) => candidate.id === 'case.switch');
  if (command === undefined) {return;}
  const args = { cycle: action.cycle.join(',') };
  const outcome = await runCoreCommand({
    command, editor, settings: readSettings(), runtime: registry.runtime, state: registry.context.globalState, hashProvider: NOOP_HASH, presetArgs: args,
  });
  if (outcome.executed) {await recordUsage(registry, { id: `case.custom.${action.id}`, title: action.title, args }, true);}
}

async function executeRecipeCommand(registry: RegistryState, recipe: Recipe): Promise<void> {
  const ran = await runDynamicRecipe(recipe, phase2Context(registry));
  if (ran) {await recordUsage(registry, { id: `recipes.run.${recipe.id}`, title: recipe.title, args: {} }, false);}
}

async function handleMenuOpen(registry: RegistryState): Promise<void> {
  const { pickCommand } = await import('./quickPick.js');
  const settings = readSettings();
  const picked = await pickCommand({ recentIds: readRecent(registry.context.globalState), customActions: settings.customActions, recipes: settings.recipes });
  if (picked?.commandId === undefined) {return;}
  if (picked.recipe !== undefined) {return executeRecipeCommand(registry, picked.recipe);}
  if (picked.customCycle !== undefined) {
    return executeCustomAction(registry, { id: picked.commandId.replace('case.custom.', ''), title: picked.label, cycle: picked.customCycle });
  }
  const entry = COMMAND_INDEX.find((candidate) => candidate.id === picked.commandId);
  if (entry !== undefined) {await executeIndexedCommand(registry, entry);}
}

async function handleRepeatLast(registry: RegistryState): Promise<void> {
  const last = registry.lastAction;
  if (last === undefined) {
    void vscode.window.showInformationMessage('StringDoctor: No previous action to repeat.');
    return;
  }
  if (last.id.startsWith('case.custom.')) {
    const cycle = (last.args['cycle'] ?? '').split(',').filter((part) => part !== '');
    return executeCustomAction(registry, { id: last.id.replace('case.custom.', ''), title: last.title, cycle });
  }
  if (last.id.startsWith('recipes.run.')) {
    const recipeId = last.id.replace('recipes.run.', '');
    const recipe = [...BUILTIN_RECIPES, ...readSettings().recipes].find((item) => item.id === recipeId);
    if (recipe !== undefined) {await executeRecipeCommand(registry, recipe);}
    return;
  }
  const entry = COMMAND_INDEX.find((candidate) => candidate.id === last.id);
  if (entry !== undefined) {await executeIndexedCommand(registry, entry, { presetArgs: last.args });}
}

function registerDynamicCommands(registry: RegistryState): vscode.Disposable[] {
  const settings = readSettings();
  const customs = settings.customActions.map((action) =>
    vscode.commands.registerCommand(`${COMMAND_PREFIX}case.custom.${action.id}`, () => executeCustomAction(registry, action)),
  );
  const recipes = [...BUILTIN_RECIPES, ...settings.recipes].map((recipe) =>
    vscode.commands.registerCommand(`${COMMAND_PREFIX}recipes.run.${recipe.id}`, () => executeRecipeCommand(registry, recipe)),
  );
  return [...customs, ...recipes];
}

function validateInitialRecipes(): void {
  const initialRecipes = readSettings().recipes;
  if (initialRecipes.length > 0) {void import('./recipesAdapter.js').then((mod) => mod.validateConfiguredRecipes(initialRecipes));}
}

export interface RegisterOptions {
  readonly context: vscode.ExtensionContext;
  readonly runtime: RuntimeServices;
  readonly statusBar: StatusBarController;
  readonly preview: PreviewController;
}

/**
 * Registers every extension command with VS Code. Called once from activateExtension()
 * (activate.ts) when the extension is activated (first command use, workspace open, ...).
 *
 * VS Code basics used here:
 * - vscode.commands.registerCommand(id, handler) makes a command executable under a
 *   unique id (e.g. "stringdoctor.case.toSnake"). The id must also be declared in
 *   package.json "contributes.commands" to appear in the command palette / keybindings.
 *   It returns a Disposable; calling dispose() on it unregisters the command.
 * - context.subscriptions is an array of Disposables that VS Code automatically
 *   disposes when the extension deactivates (e.g. "Dev: Reload Window"). Pushing every
 *   registration there means commands are unregistered before the next activation
 *   re-registers them — without this, reloads would throw "command ... already exists".
 * - vscode.workspace.onDidChangeConfiguration(cb) fires whenever the user changes any
 *   setting; it returns a Disposable (cancel the event = dispose it) and is pushed to
 *   subscriptions like the other registrations.
 *
 * What the function does, in order:
 * 1. Builds the internal registry state shared by all handlers in this file.
 * 2. Registers the static commands from the generated COMMAND_INDEX.
 * 3. Registers dynamic commands for user-defined custom case actions and recipes.
 * 4. Listens for settings changes so dynamic commands are re-registered on the fly.
 */
export function registerCommands(options: RegisterOptions): void {
  // Create one state object shared by every handler in this file (they all take
  // `registry` as their first argument). Per field:
  // - context: the VS Code ExtensionContext; holds globalState (persistent key/value
  //   storage used for the MRU list) and subscriptions (the auto-cleanup list).
  // - runtime: the shared RuntimeServices (random, now, lazy crypto/diff providers, ...).
  // - statusBar / preview: controllers for the status bar widget and the preview pane.
  // - modules: a lazy cache of command modules — a module is imported the first time
  //   one of its commands runs and kept here, so activation stays fast (nothing loads
  //   until a command is actually used).
  // - recentSteps: the last executed steps, used by "Save last N actions as recipe".
  // - hashProvider: lazily loaded hashing service; only the encode module needs it.
  // - lastAction: the most recently executed action, used by "Repeat last action".
  const registry: RegistryState = {
    context: options.context, runtime: options.runtime, statusBar: options.statusBar, preview: options.preview,
    modules: new Map(), recentSteps: [], hashProvider: undefined, lastAction: undefined,
  };
  // COMMAND_INDEX is generated (src/generated/commandIndex.ts, produced by `pnpm gen`)
  // and lists every command shipped with the extension: { id, title, group, module, ... }.
  // We iterate it instead of calling registerCommand for each command by hand.
  for (const entry of COMMAND_INDEX) {
    // Pick the handler for this command id:
    // - 'menu.open' opens the QuickPick command menu (handleMenuOpen).
    // - 'menu.repeatLast' re-runs the last executed action (handleRepeatLast).
    // - everything else is a regular command: executeIndexedCommand lazy-loads its
    //   module, finds the Command with this id and runs it on the active editor.
    const handler = entry.id === 'menu.open' ? () => handleMenuOpen(registry)
      : entry.id === 'menu.repeatLast' ? () => handleRepeatLast(registry) : () => executeIndexedCommand(registry, entry);
    // Register the command under its fully-qualified id: COMMAND_PREFIX ('stringdoctor.')
    // + entry.id, e.g. "stringdoctor.case.toSnake". COMMAND_PREFIX comes from catalog.ts
    // and matches the ids declared in package.json. The returned Disposable is pushed to
    // context.subscriptions so VS Code unregisters it on deactivation (see header above).
    options.context.subscriptions.push(vscode.commands.registerCommand(COMMAND_PREFIX + entry.id, handler));
  }
  // Besides the static commands, register commands derived from user settings:
  // one per custom case action ("stringdoctor.case.custom.<id>") and one per recipe
  // ("stringdoctor.recipes.run.<id>", built-ins + user-defined). It returns the
  // Disposables for those commands; `let` because settings can change, requiring a
  // full dispose-and-re-register cycle below.
  let dynamicDisposables = registerDynamicCommands(registry);
  // A helper that disposes every currently registered dynamic command. It is a closure
  // over the `let` binding, so whenever it is called later it sees the latest list —
  // that is exactly why dynamicDisposables must be `let`, not `const`.
  const disposeDynamic = (): void => {
    for (const item of dynamicDisposables) {item.dispose();}
  };
  // Register a single "meta-disposable" on the context instead of the many dynamic
  // disposables themselves: VS Code only ever sees one stable entry, and disposing it
  // (on extension deactivation) fans out to dispose() of all current dynamic commands.
  // A plain { dispose } object satisfies the Disposable interface.
  options.context.subscriptions.push({ dispose: disposeDynamic });
  // Validate user-configured recipes once at startup: any invalid recipe triggers a
  // VS Code warning message. It runs async (dynamic import) but is fire-and-forget,
  // so activation is never blocked by it.
  validateInitialRecipes();
  // Subscribe to workspace settings changes. The event fires for ANY setting change,
  // so the cheap event.affectsConfiguration('stringdoctor') check filters out
  // unrelated ones (e.g. editor.fontSize) before we do any work. The returned
  // Disposable is pushed to subscriptions, so the listener is removed on deactivation.
  options.context.subscriptions.push(vscode.workspace.onDidChangeConfiguration((event) => {
    if (!event.affectsConfiguration('stringdoctor')) {return;}
    // Re-read the extension settings now that they have changed.
    const updated = readSettings();
    // Apply the stringdoctor.ui.statusBar setting to the status bar widget.
    options.statusBar.updateVisibility(updated.ui.statusBar);
    // Custom actions and recipes can only be created/edited/removed through settings,
    // so the dynamic command set must be rebuilt: dispose the old registrations first…
    disposeDynamic();
    // …then re-register all dynamic commands from the fresh settings (reassigning
    // `dynamicDisposables` so the meta-disposable and the next change see the new set).
    dynamicDisposables = registerDynamicCommands(registry);
    // Re-validate recipes after the change (async via dynamic import, fire-and-forget
    // with `void`; recipesAdapter is only loaded when the user actually has recipes).
    if (updated.recipes.length > 0) {void import('./recipesAdapter.js').then((mod) => mod.validateConfiguredRecipes(updated.recipes));}
  }));
}
