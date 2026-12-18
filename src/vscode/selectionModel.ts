// Adapts VS Code TextDocument, Selections and EOL to the pure core types.
// Example: toCoreRange(selection) -> core Range; toVsCodeSelection(range) -> vscode.Selection.
import * as vscode from 'vscode';
import { position, type Position, type Range } from '../core/text/positions';
import type { LineSource } from '../core/text/textRange';

const READ_ONLY_SCHEMES = new Set(['output', 'git', 'debug', 'vscode-terminal', 'search-editor']);

export function documentLineSource(document: vscode.TextDocument): LineSource {
  return {
    lineCount: document.lineCount,
    lineAt: (line) => document.lineAt(line).text,
  };
}

export function toCorePosition(point: vscode.Position): Position {
  return position(point.line, point.character);
}

export function toCoreRange(range: vscode.Range): Range {
  return { start: toCorePosition(range.start), end: toCorePosition(range.end) };
}

export function toVsCodePosition(point: Position): vscode.Position {
  return new vscode.Position(point.line, point.character);
}

export function toVsCodeRange(range: Range): vscode.Range {
  return new vscode.Range(toVsCodePosition(range.start), toVsCodePosition(range.end));
}

export function toVsCodeSelection(range: Range): vscode.Selection {
  return new vscode.Selection(toVsCodePosition(range.start), toVsCodePosition(range.end));
}

export function eolStringOf(document: vscode.TextDocument): string {
  return document.eol === vscode.EndOfLine.CRLF ? '\r\n' : '\n';
}

export function isDocumentReadOnly(document: vscode.TextDocument): boolean {
  const scheme = document.uri.scheme;
  if (READ_ONLY_SCHEMES.has(scheme)) return true;
  return vscode.workspace.fs.isWritableFileSystem(scheme) === false;
}
