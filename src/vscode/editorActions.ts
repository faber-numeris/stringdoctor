// Editor-only selection commands: select all occurrences and CamelHumps extend/shrink.
// Example: extendSelectionCamelHumps moves the active end of each selection to the next word hump.
import * as vscode from 'vscode';
import { nextHumpEnd, previousHumpStart } from '../core/misc/camelHumps';
import { wordSpanAt } from '../core/text/textRange';

function targetTextForSelection(document: vscode.TextDocument, selection: vscode.Selection): string | undefined {
  if (!selection.isEmpty) {return document.getText(selection);}
  const line = selection.active.line;
  const span = wordSpanAt(document.lineAt(line).text, selection.active.character);
  if (span === undefined) {return undefined;}
  return document.lineAt(line).text.slice(span.start, span.end);
}

function findMatchesInDocument(document: vscode.TextDocument, needles: readonly string[]): vscode.Selection[] {
  const fullText = document.getText();
  const selections: vscode.Selection[] = [];
  const seenOffsets = new Set<string>();
  for (const needle of new Set(needles)) {
    let from = 0;
    while (from <= fullText.length) {
      const index = fullText.indexOf(needle, from);
      if (index === -1) {break;}
      const key = `${String(index)}:${String(needle.length)}`;
      if (!seenOffsets.has(key)) {
        seenOffsets.add(key);
        selections.push(new vscode.Selection(document.positionAt(index), document.positionAt(index + needle.length)));
      }
      from = index + needle.length;
    }
  }
  return selections;
}

export function selectAllOccurrences(editor: vscode.TextEditor): void {
  const needles = editor.selections
    .map((selection) => targetTextForSelection(editor.document, selection))
    .filter((text): text is string => text !== undefined && text.length > 0);
  if (needles.length === 0) {return;}
  const found = findMatchesInDocument(editor.document, needles);
  if (found.length > 0) {editor.selections = found;}
}

function moveActive(selection: vscode.Selection, character: number): vscode.Selection {
  return new vscode.Selection(selection.anchor, new vscode.Position(selection.active.line, character));
}

export function extendSelectionCamelHumps(editor: vscode.TextEditor): void {
  editor.selections = editor.selections.map((selection) => {
    const lineText = editor.document.lineAt(selection.active.line).text;
    const next = nextHumpEnd(lineText, selection.active.character);
    return next === undefined ? selection : moveActive(selection, next);
  });
}

function shrinkForward(selection: vscode.Selection, lineText: string): vscode.Selection {
  const previous = previousHumpStart(lineText, selection.active.character);
  if (previous === undefined) {return selection;}
  const sameLine = selection.anchor.line === selection.active.line;
  const clamped = sameLine ? Math.max(selection.anchor.character, previous) : previous;
  return moveActive(selection, clamped);
}

function shrinkBackward(selection: vscode.Selection, lineText: string): vscode.Selection {
  const next = nextHumpEnd(lineText, selection.active.character);
  if (next === undefined) {return selection;}
  const sameLine = selection.anchor.line === selection.active.line;
  const clamped = sameLine ? Math.min(selection.anchor.character, next) : next;
  return moveActive(selection, clamped);
}

export function shrinkSelectionCamelHumps(editor: vscode.TextEditor): void {
  editor.selections = editor.selections.map((selection) => {
    if (selection.isEmpty) {return selection;}
    const lineText = editor.document.lineAt(selection.active.line).text;
    return selection.active.isAfter(selection.anchor) ? shrinkForward(selection, lineText) : shrinkBackward(selection, lineText);
  });
}
