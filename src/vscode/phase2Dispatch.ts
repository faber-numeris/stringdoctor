// Lazy dispatcher for Phase 2 adapter commands (recipes, rename, replace, preview grep, cursors).
// Example: dispatchPhase2Command(state, 'cursor.splitToLines') lazy-loads cursorActions on first use.
import * as vscode from 'vscode';
import type { Recipe, RecipeStep } from '../core/recipes/types';
import type { PreviewController } from './preview';
import type { RuntimeServices } from './services/runtimeServices';
import { readSettings } from './settings';

export interface Phase2Context {
  readonly runtime: RuntimeServices;
  readonly preview: PreviewController;
  readonly recentSteps: readonly RecipeStep[];
  readonly runCoreById: (id: string, mode: 'apply' | 'preview') => Promise<void>;
}

const PHASE2_IDS = new Set([
  'recipes.run',
  'recipes.runPreview',
  'recipes.saveRecent',
  'recipes.export',
  'recipes.import',
  'case.switchAndRename',
  'case.replacePreservingCase',
  'case.replacePreservingCasePreview',
  'filter.grepPreview',
  'cursor.pasteLines',
  'cursor.splitToLines',
  'cursor.splitByRegex',
  'cursor.selectRegexMatches',
  'cursor.insertLineNumbers',
]);

export function isPhase2AdapterCommand(id: string): boolean {
  return PHASE2_IDS.has(id);
}

async function dispatchRecipes(id: string, ctx: Phase2Context): Promise<boolean> {
  const recipes = await import('./recipesAdapter.js');
  const settings = readSettings();
  if (id === 'recipes.saveRecent') {
    await recipes.saveRecentAsRecipe(ctx.recentSteps, settings);
    return true;
  }
  if (id === 'recipes.export') {
    await recipes.exportRecipes(settings);
    return true;
  }
  if (id === 'recipes.import') {
    await recipes.importRecipes(settings);
    return true;
  }
  const editor = vscode.window.activeTextEditor;
  if (editor === undefined) {return false;}
  const previewMode = id === 'recipes.runPreview' ? 'preview' : 'apply';
  await recipes.pickAndRunRecipe(editor, settings, { runtime: ctx.runtime, previewMode, previewController: ctx.preview });
  return true;
}

async function dispatchCursor(id: string, editor: vscode.TextEditor): Promise<boolean> {
  const cursor = await import('./cursorActions.js');
  if (id === 'cursor.pasteLines') {await cursor.pasteClipboardLines(editor);}
  else if (id === 'cursor.splitToLines') {cursor.splitSelectionIntoLines(editor);}
  else if (id === 'cursor.splitByRegex') {await cursor.splitByRegex(editor);}
  else if (id === 'cursor.selectRegexMatches') {await cursor.selectRegexMatches(editor);}
  else if (id === 'cursor.insertLineNumbers') {await cursor.insertLineNumbers(editor);}
  return true;
}

async function dispatchRenameOrReplace(id: string, editor: vscode.TextEditor, ctx: Phase2Context): Promise<boolean> {
  const mod = await import('./renameAndReplace.js');
  const settings = readSettings();
  if (id === 'case.switchAndRename') {
    await mod.switchCaseAndRename(editor, settings);
    return true;
  }
  const previewMode = id === 'case.replacePreservingCasePreview' ? 'preview' : 'apply';
  await mod.replacePreservingCaseCommand({ editor, settings, previewMode, previewController: ctx.preview });
  return true;
}

export async function dispatchPhase2Command(id: string, ctx: Phase2Context): Promise<boolean> {
  if (id.startsWith('recipes.')) {return dispatchRecipes(id, ctx);}
  if (id === 'filter.grepPreview') {
    await ctx.runCoreById('filter.grep', 'preview');
    return true;
  }
  const editor = vscode.window.activeTextEditor;
  if (editor === undefined) {return false;}
  if (id.startsWith('cursor.')) {return dispatchCursor(id, editor);}
  return dispatchRenameOrReplace(id, editor, ctx);
}

export async function runDynamicRecipe(recipe: Recipe, ctx: Phase2Context): Promise<boolean> {
  const editor = vscode.window.activeTextEditor;
  if (editor === undefined) {return false;}
  const recipes = await import('./recipesAdapter.js');
  return recipes.executeRecipe({
    recipe,
    editor,
    settings: readSettings(),
    runtime: ctx.runtime,
    previewMode: 'apply',
    previewController: ctx.preview,
  });
}
