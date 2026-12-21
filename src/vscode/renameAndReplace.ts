// Adapters for Phase 2 rename-aware case switching and case-preserving find/replace.
// Example: switchCaseAndRename uses VS Code's rename provider and falls back to plain edit on failure.
import * as vscode from 'vscode';
import { replacePreservingCase } from '../core/case/casePreservingReplace';
import { nextInCycle } from '../core/case/switchCase';
import { ok } from '../core/result';
import { planEdits } from '../core/text/editPlan';
import { resolveTargets } from '../core/text/targets';
import { applyEditPlan } from './applyEdits';
import type { PreviewController } from './preview';
import { documentLineSource, isDocumentReadOnly, toCoreRange, toVsCodeRange } from './selectionModel';
import type { ExtensionSettings } from './settings';

const STATUS_FALLBACK_MS = 4000;

async function tryWorkspaceRename(uri: vscode.Uri, position: vscode.Position, newName: string): Promise<boolean> {
  try {
    const edit = await vscode.commands.executeCommand<vscode.WorkspaceEdit | undefined>(
      'vscode.executeDocumentRenameProvider',
      uri,
      position,
      newName,
    );
    if (edit === undefined || edit.size === 0) {return false;}
    return await vscode.workspace.applyEdit(edit);
  } catch {
    return false;
  }
}

export async function switchCaseAndRename(editor: vscode.TextEditor, settings: ExtensionSettings): Promise<void> {
  if (isDocumentReadOnly(editor.document)) {
    void vscode.window.showWarningMessage('StringDoctor: Cannot edit a read-only document.');
    return;
  }
  const source = documentLineSource(editor.document);
  const selections = editor.selections.map(toCoreRange);
  const targets = resolveTargets(selections, source, { scope: 'selection', emptySelection: settings.core.emptySelection });
  const first = targets[0];
  if (first === undefined) {return;}
  const next = nextInCycle(first.text, settings.core.caseCycle, { acronyms: settings.core.caseAcronyms });
  if (!next.ok) {
    void vscode.window.showWarningMessage(`StringDoctor: ${next.error}`);
    return;
  }
  const renamed = await tryWorkspaceRename(editor.document.uri, toVsCodeRange(first.range).start, next.value);
  if (renamed) {return;}
  const outcomes = targets.map((target) => nextInCycle(target.text, settings.core.caseCycle, { acronyms: settings.core.caseAcronyms }));
  const plan = planEdits({ targets, outcomes, source, selections });
  await applyEditPlan(editor, plan);
  vscode.window.setStatusBarMessage('StringDoctor: Rename provider unavailable; applied plain text edit.', STATUS_FALLBACK_MS);
}

function excludeGlobPattern(): string | undefined {
  const exclude = vscode.workspace.getConfiguration('files').get<Record<string, boolean>>('exclude', {});
  const globs = Object.entries(exclude).filter(([, enabled]) => enabled).map(([glob]) => glob);
  return globs.length === 0 ? undefined : `{${globs.join(',')}}`;
}

async function replaceInWorkspace(find: string, replace: string, settings: ExtensionSettings): Promise<void> {
  const uris = await vscode.workspace.findFiles('**/*', excludeGlobPattern());
  const edit = new vscode.WorkspaceEdit();
  let totalCount = 0;
  for (const uri of uris) {
    const doc = await vscode.workspace.openTextDocument(uri);
    const result = replacePreservingCase({ text: doc.getText(), find, replace, acronyms: settings.core.caseAcronyms });
    if (!result.ok || result.value.count === 0) {continue;}
    totalCount += result.value.count;
    const fullRange = new vscode.Range(0, 0, doc.lineCount - 1, doc.lineAt(doc.lineCount - 1).text.length);
    edit.replace(uri, fullRange, result.value.text, { needsConfirmation: true, label: 'Replace preserving case' });
  }
  if (totalCount === 0) {
    void vscode.window.showInformationMessage('StringDoctor: No matching identifiers found in workspace.');
    return;
  }
  await vscode.workspace.applyEdit(edit, { isRefactoring: true });
}

export interface CaseReplaceCommandRequest {
  readonly editor: vscode.TextEditor;
  readonly settings: ExtensionSettings;
  readonly previewMode: 'apply' | 'preview';
  readonly previewController: PreviewController;
}

interface EditorReplaceInput {
  readonly request: CaseReplaceCommandRequest;
  readonly find: string;
  readonly replace: string;
  readonly scopeChoice: string;
}

async function replaceInEditor(input: EditorReplaceInput): Promise<void> {
  const { request, find, replace, scopeChoice } = input;
  const { editor, settings } = request;
  if (isDocumentReadOnly(editor.document)) {
    void vscode.window.showWarningMessage('StringDoctor: Cannot edit a read-only document.');
    return;
  }
  const source = documentLineSource(editor.document);
  const selections = editor.selections.map(toCoreRange);
  const scope = scopeChoice === 'Selection' && editor.selections.some((s) => !s.isEmpty) ? 'selection' : 'document';
  const targets = resolveTargets(selections, source, { scope, emptySelection: settings.core.emptySelection });
  const results = targets.map((t) => replacePreservingCase({ text: t.text, find, replace, acronyms: settings.core.caseAcronyms }));
  const failed = results.find((result): result is { readonly ok: false; readonly error: string } => !result.ok);
  if (failed !== undefined) {
    void vscode.window.showWarningMessage(`StringDoctor: ${failed.error}`);
    return;
  }
  const plan = planEdits({ targets, outcomes: results.map((r) => (r.ok ? ok(r.value.text) : r)), source, selections });
  const shouldPreview = request.previewMode === 'preview' || settings.ui.previewBeforeApply;
  if (shouldPreview) {await request.previewController.previewPlan({ editor, title: 'Replace preserving case', plan });}
  else {await applyEditPlan(editor, plan);}
}

export async function replacePreservingCaseCommand(request: CaseReplaceCommandRequest): Promise<void> {
  const { editor, settings } = request;
  const find = await vscode.window.showInputBox({ prompt: 'Find identifier (case-preserving)', value: editor.document.getText(editor.selection) });
  if (find === undefined || find === '') {return;}
  const replace = await vscode.window.showInputBox({ prompt: `Replace "${find}" with`, value: find });
  if (replace === undefined) {return;}
  const scopeChoice = await vscode.window.showQuickPick(['Selection', 'Current file', 'Workspace'], { placeHolder: 'Replace scope' });
  if (scopeChoice === undefined) {return;}
  if (scopeChoice === 'Workspace') {await replaceInWorkspace(find, replace, settings);}
  else {await replaceInEditor({ request, find, replace, scopeChoice });}
}
