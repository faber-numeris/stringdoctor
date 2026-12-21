// VS Code adapters for Phase 2 multi-cursor helpers (cursor.*).
// Example: pasteLines distributes clipboard lines across cursors in one atomic edit().
import * as vscode from 'vscode';
import { distributeLines, findRegexSpans, generateNumberSequence } from '../core/cursor/helpers';
import { isDocumentReadOnly } from './selectionModel';

function guardEditable(editor: vscode.TextEditor): boolean {
  if (!isDocumentReadOnly(editor.document)) {return true;}
  void vscode.window.showWarningMessage('StringDoctor: Cannot edit a read-only document.');
  return false;
}

export async function pasteClipboardLines(editor: vscode.TextEditor): Promise<void> {
  if (!guardEditable(editor)) {return;}
  const clipboard = await vscode.env.clipboard.readText();
  if (clipboard === '') {return;}
  const values = distributeLines(clipboard, editor.selections.length);
  await editor.edit((builder) => {
    editor.selections.forEach((selection, index) => {
      builder.replace(selection, values[index] ?? '');
    });
  });
}

export function splitSelectionIntoLines(editor: vscode.TextEditor): void {
  const next: vscode.Selection[] = [];
  for (const selection of editor.selections) {
    const endLine = selection.end.character === 0 && selection.end.line > selection.start.line
      ? selection.end.line - 1
      : selection.end.line;
    for (let line = selection.start.line; line <= endLine; line += 1) {
      const endPos = new vscode.Position(line, editor.document.lineAt(line).text.length);
      next.push(new vscode.Selection(endPos, endPos));
    }
  }
  if (next.length > 0) {editor.selections = next;}
}

async function matchRegexInSelections(editor: vscode.TextEditor, collapseToCaret: 'caret' | 'select'): Promise<void> {
  const pattern = await vscode.window.showInputBox({ prompt: 'Regex or /pattern/flags to match inside selection' });
  if (pattern === undefined || pattern === '') {return;}
  const next: vscode.Selection[] = [];
  for (const selection of editor.selections) {
    const baseOffset = editor.document.offsetAt(selection.start);
    const spans = findRegexSpans(editor.document.getText(selection), pattern);
    if (!spans.ok) {
      void vscode.window.showWarningMessage(`StringDoctor: ${spans.error}`);
      return;
    }
    for (const span of spans.value) {
      const start = editor.document.positionAt(baseOffset + span.start);
      const end = collapseToCaret === 'caret' ? start : editor.document.positionAt(baseOffset + span.end);
      next.push(new vscode.Selection(start, end));
    }
  }
  if (next.length > 0) {editor.selections = next;}
}

export async function splitByRegex(editor: vscode.TextEditor): Promise<void> {
  await matchRegexInSelections(editor, 'caret');
}

export async function selectRegexMatches(editor: vscode.TextEditor): Promise<void> {
  await matchRegexInSelections(editor, 'select');
}

export async function insertLineNumbers(editor: vscode.TextEditor): Promise<void> {
  if (!guardEditable(editor)) {return;}
  const startRaw = await vscode.window.showInputBox({ prompt: 'Start number', value: '1' });
  if (startRaw === undefined) {return;}
  const stepRaw = await vscode.window.showInputBox({ prompt: 'Step', value: '1' });
  if (stepRaw === undefined) {return;}
  const format = await vscode.window.showInputBox({ prompt: 'Format template ({n} or {n:03})', value: '{n}' });
  if (format === undefined) {return;}
  const start = Number(startRaw);
  const step = Number(stepRaw);
  if (!Number.isFinite(start) || !Number.isFinite(step)) {
    void vscode.window.showWarningMessage('StringDoctor: Start and step must be valid numbers.');
    return;
  }
  const values = generateNumberSequence(editor.selections.length, { start, step, format });
  await editor.edit((builder) => {
    editor.selections.forEach((selection, index) => {
      builder.replace(selection, values[index] ?? '');
    });
  });
}
