// CodeAction provider offering one-click "Replace with decoded <value>" Quick Fixes / Rewrites.
// Example: cursor on "aGVsbG8gd29ybGQ=" offers "StringDoctor: Replace with decoded Base64".
import * as vscode from 'vscode';
import { readSettings } from './settings';

const MAX_CANDIDATE_CHARS = 4096;

interface ActionInput {
  readonly document: vscode.TextDocument;
  readonly replaceRange: vscode.Range;
  readonly label: string;
  readonly replacement: string;
}

function buildAction(input: ActionInput): vscode.CodeAction {
  const action = new vscode.CodeAction(`StringDoctor: Replace with decoded ${input.label}`, vscode.CodeActionKind.QuickFix);
  const edit = new vscode.WorkspaceEdit();
  edit.replace(input.document.uri, input.replaceRange, input.replacement);
  action.edit = edit;
  return action;
}

export function registerCodeActionProvider(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.languages.registerCodeActionsProvider(
      '*',
      {
        provideCodeActions: async (document, range) => {
          const settings = readSettings();
          if (!settings.hover.enabled) {return [];}
          const text = range.isEmpty ? document.lineAt(range.start.line).text : document.getText(range);
          if (text.length === 0 || text.length > MAX_CANDIDATE_CHARS) {return [];}
          const offset = range.isEmpty ? range.start.character : Math.floor(text.length / 2);
          const { detectAtOffset } = await import('../core/detectors/registry.js');
          const match = detectAtOffset(text, offset, { toggles: settings.hover.detectors, nowMs: Date.now() });
          if (match === undefined) {return [];}
          const origin = range.isEmpty ? new vscode.Position(range.start.line, 0) : range.start;
          const matchRange = new vscode.Range(origin.line, origin.character + match.start, origin.line, origin.character + match.end);
          return [buildAction({ document, replaceRange: matchRange, label: match.decoded.label, replacement: match.decoded.replacement })];
        },
      },
      { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix, vscode.CodeActionKind.RefactorRewrite] },
    ),
  );
}
