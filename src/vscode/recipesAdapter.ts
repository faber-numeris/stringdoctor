// VS Code adapter for Phase 2 recipes: run, preview, validate, save recent, export, import.
// Example: executeRecipe({ recipe, editor, settings, runtime, previewMode, previewController }).
import * as vscode from 'vscode';
import type { Command, RunContext } from '../core/command';
import type { ExtrasModuleKey } from '../core/extras/registry';
import { BUILTIN_RECIPES } from '../core/recipes/builtins';
import { type CommandLookup, runRecipe, validateRecipe } from '../core/recipes/engine';
import type { Recipe, RecipeStep } from '../core/recipes/types';
import { loadCommandModule, type ModuleKey } from '../core/registry';
import { err, ok, type Result } from '../core/result';
import { planEdits } from '../core/text/editPlan';
import { resolveTargets } from '../core/text/targets';
import { applyEditPlan } from './applyEdits';
import type { PreviewController } from './preview';
import { documentLineSource, isDocumentReadOnly, toCoreRange } from './selectionModel';
import type { RuntimeServices } from './services/runtimeServices';
import type { ExtensionSettings } from './settings';

const KNOWN_MODULES = new Set<string>(['case', 'escape', 'encode', 'numbers', 'sort', 'align', 'filter', 'misc']);
const EXTRAS_PREFIX_MAP: Readonly<Record<string, ExtrasModuleKey>> = {
  convert: 'extras.convert',
  generate: 'extras.generate',
  list: 'extras.list',
  util: 'extras.util',
};
const JSON_INDENT = 2;
const DEFAULT_TAB_SIZE = 4;
const DEFAULT_RECENT_COUNT = 3;
const DECIMAL_RADIX = 10;

export interface ExecuteRecipeRequest {
  readonly recipe: Recipe;
  readonly editor: vscode.TextEditor;
  readonly settings: ExtensionSettings;
  readonly runtime: RuntimeServices;
  readonly previewMode: 'apply' | 'preview';
  readonly previewController: PreviewController;
}

function allRecipes(settings: ExtensionSettings): readonly Recipe[] {
  return [...BUILTIN_RECIPES, ...settings.recipes];
}

function moduleForOp(op: string): string | undefined {
  if (op === 'filter.jsonYaml') {return 'filterYaml';}
  if (op === 'convert.jsonToml') {return 'extras.convertToml';}
  const prefix = op.split('.')[0] ?? '';
  if (KNOWN_MODULES.has(prefix)) {return prefix;}
  return EXTRAS_PREFIX_MAP[prefix];
}

function collectModuleKeys(recipes: readonly Recipe[]): Set<string> {
  const needed = new Set<string>();
  for (const recipe of recipes) {
    for (const step of recipe.steps) {
      const moduleKey = moduleForOp(step.op);
      if (moduleKey !== undefined) {needed.add(moduleKey);}
    }
  }
  return needed;
}

async function buildLookupForRecipes(recipes: readonly Recipe[]): Promise<CommandLookup> {
  const needed = collectModuleKeys(recipes);
  const map = new Map<string, Command>();
  const extrasNeeded = [...needed].some((key) => key.startsWith('extras.'));
  const extrasLoader = extrasNeeded ? (await import('../core/extras/registry.js')).loadExtrasModule : undefined;
  for (const key of needed) {
    const commands = key.startsWith('extras.') && extrasLoader !== undefined
      ? await extrasLoader(key as ExtrasModuleKey)
      : await loadCommandModule(key as ModuleKey);
    for (const command of commands) {map.set(command.id, command);}
  }
  return map;
}

export async function validateConfiguredRecipes(recipes: readonly Recipe[]): Promise<void> {
  if (recipes.length === 0) {return;}
  const lookup = await buildLookupForRecipes(recipes);
  for (const recipe of recipes) {
    const checked = validateRecipe(recipe, lookup);
    if (!checked.ok) {
      void vscode.window.showWarningMessage(`StringDoctor recipe "${recipe.id}": ${checked.error.join('; ')}`);
    }
  }
}

function recipeContext(editor: vscode.TextEditor, settings: ExtensionSettings, runtime: RuntimeServices): RunContext {
  const rawTab = editor.options.tabSize;
  const tabSize = typeof rawTab === 'number' && rawTab > 0 ? rawTab : DEFAULT_TAB_SIZE;
  return {
    settings: settings.core,
    services: { hash: { hashHex: () => '' }, random: runtime.random, now: runtime.now },
    tabSize,
    args: {},
    languageId: editor.document.languageId,
  };
}

async function validateSingle(recipe: Recipe): Promise<CommandLookup | undefined> {
  const lookup = await buildLookupForRecipes([recipe]);
  const validation = validateRecipe(recipe, lookup);
  if (validation.ok) {return lookup;}
  void vscode.window.showWarningMessage(`StringDoctor recipe "${recipe.title}": ${validation.error.join('; ')}`);
  return undefined;
}

export async function executeRecipe(request: ExecuteRecipeRequest): Promise<boolean> {
  const { recipe, editor, settings, runtime } = request;
  if (isDocumentReadOnly(editor.document)) {
    void vscode.window.showWarningMessage('StringDoctor: Cannot edit a read-only document.');
    return false;
  }
  const lookup = await validateSingle(recipe);
  if (lookup === undefined) {return false;}
  const selections = editor.selections.map(toCoreRange);
  const hasSelection = editor.selections.some((sel) => !sel.isEmpty);
  const source = documentLineSource(editor.document);
  const targets = resolveTargets(selections, source, { scope: hasSelection ? 'selection' : 'document', emptySelection: 'word' });
  if (targets.length === 0) {return false;}
  const result = runRecipe({ recipe, input: targets.map((t) => t.text), context: recipeContext(editor, settings, runtime), lookup });
  if (!result.ok) {
    void vscode.window.showWarningMessage(`StringDoctor recipe "${recipe.title}": ${result.error}`);
    return false;
  }
  const plan = planEdits({ targets, outcomes: result.value.map((value) => ok(value)), source, selections });
  const shouldPreview = request.previewMode === 'preview' || settings.ui.previewBeforeApply;
  return shouldPreview ? request.previewController.previewPlan({ editor, title: recipe.title, plan }) : applyEditPlan(editor, plan);
}

export async function pickAndRunRecipe(
  editor: vscode.TextEditor,
  settings: ExtensionSettings,
  options: { readonly runtime: RuntimeServices; readonly previewMode: 'apply' | 'preview'; readonly previewController: PreviewController },
): Promise<Recipe | undefined> {
  const picked = await vscode.window.showQuickPick(
    allRecipes(settings).map((recipe) => ({ label: recipe.title, description: recipe.id, recipe })),
    { placeHolder: 'Select a StringDoctor recipe to run', matchOnDescription: true },
  );
  if (picked === undefined) {return undefined;}
  await executeRecipe({ recipe: picked.recipe, editor, settings, ...options });
  return picked.recipe;
}

function slugId(title: string): string {
  const cleaned = title.toLowerCase().replace(/[^a-z0-9]+/gu, '-').replace(/^-|-$/gu, '');
  return `custom.${cleaned || 'recipe'}`;
}

async function promptStepCount(maxCount: number): Promise<number | undefined> {
  const raw = await vscode.window.showInputBox({
    prompt: `How many recent actions to include (1-${String(maxCount)})?`,
    value: String(Math.min(maxCount, DEFAULT_RECENT_COUNT)),
  });
  if (raw === undefined) {return undefined;}
  const count = Number.parseInt(raw, DECIMAL_RADIX);
  if (Number.isInteger(count) && count >= 1 && count <= maxCount) {return count;}
  void vscode.window.showWarningMessage('StringDoctor: Invalid action count.');
  return undefined;
}

async function saveRecipesConfig(recipes: readonly Recipe[]): Promise<void> {
  const target = vscode.workspace.workspaceFolders?.length ? vscode.ConfigurationTarget.Workspace : vscode.ConfigurationTarget.Global;
  await vscode.workspace.getConfiguration('stringdoctor').update('recipes', recipes, target);
}

export async function saveRecentAsRecipe(history: readonly RecipeStep[], settings: ExtensionSettings): Promise<void> {
  if (history.length === 0) {
    void vscode.window.showInformationMessage('StringDoctor: No recent actions recorded yet.');
    return;
  }
  const count = await promptStepCount(history.length);
  if (count === undefined) {return;}
  const title = await vscode.window.showInputBox({ prompt: 'Recipe title', value: 'My Recipe' });
  if (title === undefined || title.trim() === '') {return;}
  const recipe: Recipe = { id: slugId(title), title: title.trim(), steps: history.slice(-count) };
  await saveRecipesConfig([...settings.recipes, recipe]);
  void vscode.window.showInformationMessage(`StringDoctor: Saved recipe "${recipe.title}" (${recipe.id}).`);
}

export async function exportRecipes(settings: ExtensionSettings): Promise<void> {
  const content = `${JSON.stringify(settings.recipes, null, JSON_INDENT)}\n`;
  const document = await vscode.workspace.openTextDocument({ content, language: 'json' });
  await vscode.window.showTextDocument(document);
}

function parseRecipeArray(raw: string): Result<readonly Recipe[]> {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? ok(parsed as Recipe[]) : err('Expected a JSON array of recipes.');
  } catch {
    return err('Invalid JSON.');
  }
}

async function validateImportedRecipes(candidates: readonly Recipe[]): Promise<string | undefined> {
  const lookup = await buildLookupForRecipes(candidates);
  for (const recipe of candidates) {
    const check = validateRecipe(recipe, lookup);
    if (!check.ok) {return `Import failed for "${recipe.id}": ${check.error.join('; ')}`;}
  }
  return undefined;
}

export async function importRecipes(settings: ExtensionSettings): Promise<void> {
  const activeText = vscode.window.activeTextEditor?.document.getText() ?? '';
  const raw = activeText.trim().startsWith('[') ? activeText : await vscode.window.showInputBox({ prompt: 'Paste recipe JSON array' });
  if (raw === undefined || raw.trim() === '') {return;}
  const parsed = parseRecipeArray(raw);
  if (!parsed.ok) {
    void vscode.window.showWarningMessage(`StringDoctor: ${parsed.error}`);
    return;
  }
  const validationError = await validateImportedRecipes(parsed.value);
  if (validationError !== undefined) {
    void vscode.window.showWarningMessage(`StringDoctor: ${validationError}`);
    return;
  }
  await saveRecipesConfig([...settings.recipes, ...parsed.value]);
  void vscode.window.showInformationMessage(`StringDoctor: Imported ${String(parsed.value.length)} recipe(s).`);
}
