// Diff preview for risky transforms using a virtual read-only document + CodeLens Apply/Cancel.
// Example: preview.previewPlan({ editor, title: 'Grep', plan }) opens vscode.diff and awaits user choice.
import * as vscode from 'vscode';
import type { EditPlan } from '../core/text/editPlan';
import { applyEditPlan } from './applyEdits';

const PREVIEW_SCHEME = 'stringdoctor-preview';
const APPLY_CMD = 'stringdoctor._previewApply';
const CANCEL_CMD = 'stringdoctor._previewCancel';

interface PendingPreview {
  readonly editor: vscode.TextEditor;
  readonly plan: EditPlan;
  readonly content: string;
}

interface PreviewRequest {
  readonly editor: vscode.TextEditor;
  readonly title: string;
  readonly plan: EditPlan;
}

export interface PreviewController {
  readonly previewPlan: (request: PreviewRequest) => Promise<boolean>;
  readonly dispose: () => void;
}

function buildPreviewText(document: vscode.TextDocument, plan: EditPlan): string {
  const eol = document.eol === vscode.EndOfLine.CRLF ? '\r\n' : '\n';
  let text = document.getText();
  const sorted = [...plan.edits]
    .map((edit) => {
      const start = document.offsetAt(new vscode.Position(edit.range.start.line, edit.range.start.character));
      const end = document.offsetAt(new vscode.Position(edit.range.end.line, edit.range.end.character));
      return { start, end, newText: eol === '\n' ? edit.newText : edit.newText.replaceAll('\n', eol) };
    })
    .sort((left, right) => right.start - left.start);
  for (const item of sorted) {text = text.slice(0, item.start) + item.newText + text.slice(item.end);}
  return text;
}

function createCodeLenses(uri: vscode.Uri): vscode.CodeLens[] {
  const top = new vscode.Range(0, 0, 0, 0);
  return [
    new vscode.CodeLens(top, { title: '$(check) Apply StringDoctor changes', command: APPLY_CMD, arguments: [uri.toString()] }),
    new vscode.CodeLens(top, { title: '$(x) Cancel preview', command: CANCEL_CMD, arguments: [uri.toString()] }),
  ];
}

interface ProviderDeps {
  readonly pending: Map<string, PendingPreview>;
  readonly emitter: vscode.EventEmitter<vscode.Uri>;
  readonly applyPending: (uriKey: string) => Promise<boolean>;
}

function registerPreviewProviders(deps: ProviderDeps): { dispose: () => void }[] {
  return [
    deps.emitter,
    vscode.workspace.registerTextDocumentContentProvider(PREVIEW_SCHEME, {
      onDidChange: deps.emitter.event,
      provideTextDocumentContent: (uri) => deps.pending.get(uri.toString())?.content ?? '',
    }),
    vscode.languages.registerCodeLensProvider({ scheme: PREVIEW_SCHEME }, {
      provideCodeLenses: (document) => (deps.pending.has(document.uri.toString()) ? createCodeLenses(document.uri) : []),
    }),
    vscode.commands.registerCommand(APPLY_CMD, (uriKey: string) => deps.applyPending(uriKey)),
    vscode.commands.registerCommand(CANCEL_CMD, (uriKey: string) => {
      deps.pending.delete(uriKey);
    }),
  ];
}

async function runDiffPrompt(deps: ProviderDeps & { readonly request: PreviewRequest; readonly uri: vscode.Uri }): Promise<boolean> {
  await vscode.commands.executeCommand('vscode.diff', deps.request.editor.document.uri, deps.uri, `StringDoctor Preview: ${deps.request.title}`);
  const choice = await vscode.window.showInformationMessage(`Apply StringDoctor changes (${deps.request.title})?`, 'Apply', 'Cancel');
  if (choice === 'Apply') {return deps.applyPending(deps.uri.toString());}
  deps.pending.delete(deps.uri.toString());
  return false;
}

export function createPreviewController(): PreviewController {
  const pending = new Map<string, PendingPreview>();
  const emitter = new vscode.EventEmitter<vscode.Uri>();
  let counter = 0;

  const applyPending = async (uriKey: string): Promise<boolean> => {
    const entry = pending.get(uriKey);
    if (entry === undefined) {return false;}
    pending.delete(uriKey);
    return applyEditPlan(entry.editor, entry.plan);
  };
  const disposables = registerPreviewProviders({ pending, emitter, applyPending });

  return {
    previewPlan: async (request) => {
      if (request.plan.edits.length === 0) {return applyEditPlan(request.editor, request.plan);}
      counter += 1;
      const uri = vscode.Uri.parse(`${PREVIEW_SCHEME}://preview/${String(counter)}-${encodeURIComponent(request.title)}`);
      pending.set(uri.toString(), { editor: request.editor, plan: request.plan, content: buildPreviewText(request.editor.document, request.plan) });
      emitter.fire(uri);
      return runDiffPrompt({ pending, emitter, applyPending, request, uri });
    },
    dispose: () => {
      for (const item of disposables) {item.dispose();}
    },
  };
}
