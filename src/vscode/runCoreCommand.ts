// Executes a pure core command against the active VS Code TextEditor, supporting optional preview.
// Example: runCoreCommand({ command, editor, settings, runtime, state, hashProvider }) -> CoreRunResult.
import * as vscode from 'vscode';
import type { Command, KeyRange, RunContext } from '../core/command';
import type { HashProvider } from '../core/services/services';
import { planEdits } from '../core/text/editPlan';
import { resolveTargets, type Target } from '../core/text/targets';
import { applyEditPlan } from './applyEdits';
import { runWithProgressIfLarge } from './largeDocument';
import type { PreviewController } from './preview';
import { documentLineSource, isDocumentReadOnly, toCoreRange } from './selectionModel';
import type { RuntimeServices } from './services/runtimeServices';
import type { ExtensionSettings } from './settings';

export interface CoreRunRequest {
  readonly command: Command;
  readonly editor: vscode.TextEditor;
  readonly settings: ExtensionSettings;
  readonly runtime: RuntimeServices;
  readonly state: vscode.Memento;
  readonly hashProvider: HashProvider;
  readonly presetArgs?: Readonly<Record<string, string>>;
  readonly previewMode?: 'apply' | 'preview';
  readonly previewController?: PreviewController;
}

export interface CoreRunResult {
  readonly executed: boolean;
  readonly args: Readonly<Record<string, string>>;
}

const DEFAULT_TAB_SIZE = 4;
const NOT_EXECUTED: CoreRunResult = { executed: false, args: {} };
const RISKY_PREVIEW_COMMANDS = new Set(['filter.grep', 'filter.invertedGrep', 'filter.groupByGrep']);

async function resolveArgs(request: CoreRunRequest): Promise<Readonly<Record<string, string>> | undefined> {
  if (request.presetArgs !== undefined) {return request.presetArgs;}
  const inputs = request.command.inputs;
  if (inputs === undefined || inputs.length === 0) {return {};}
  const { collectInputs } = await import('./prompts.js');
  return collectInputs(inputs, request.state, request.settings.ui.grepHistorySize);
}

function keysForTargets(targets: readonly Target[]): readonly KeyRange[] | undefined {
  const keys = targets.flatMap((target) => (target.key === undefined ? [] : [target.key]));
  return keys.length === targets.length ? keys : undefined;
}

function buildContext(request: CoreRunRequest, targets: readonly Target[], args: Readonly<Record<string, string>>): RunContext {
  const rawTabSize = request.editor.options.tabSize;
  const tabSize = typeof rawTabSize === 'number' && rawTabSize > 0 ? rawTabSize : DEFAULT_TAB_SIZE;
  const services = { hash: request.hashProvider, random: request.runtime.random, now: request.runtime.now };
  const keys = request.command.scope === 'subselection' ? keysForTargets(targets) : undefined;
  const languageId = request.editor.document.languageId;
  return {
    settings: request.settings.core,
    services,
    tabSize,
    args,
    ...(languageId ? { languageId } : {}),
    ...(keys === undefined ? {} : { keys }),
  };
}

function shouldPreview(request: CoreRunRequest): boolean {
  if (request.previewMode === 'preview') {return true;}
  return request.settings.ui.previewBeforeApply && RISKY_PREVIEW_COMMANDS.has(request.command.id);
}

export async function runCoreCommand(request: CoreRunRequest): Promise<CoreRunResult> {
  const { editor, command, settings } = request;
  if (isDocumentReadOnly(editor.document)) {
    void vscode.window.showWarningMessage('StringDoctor: Cannot edit a read-only document.');
    return NOT_EXECUTED;
  }
  const source = documentLineSource(editor.document);
  const selections = editor.selections.map(toCoreRange);
  const targets = resolveTargets(selections, source, { scope: command.scope, emptySelection: settings.core.emptySelection });
  if (targets.length === 0) {return NOT_EXECUTED;}
  const args = await resolveArgs(request);
  if (args === undefined) {return NOT_EXECUTED;}
  const outcomes = await runWithProgressIfLarge({ command, targets, context: buildContext(request, targets, args) });
  if (outcomes === undefined) {return NOT_EXECUTED;}
  const plan = planEdits({ targets, outcomes, source, selections });
  const applied = shouldPreview(request) && request.previewController !== undefined
    ? await request.previewController.previewPlan({ editor, title: command.title, plan })
    : await applyEditPlan(editor, plan);
  return applied ? { executed: true, args } : NOT_EXECUTED;
}
