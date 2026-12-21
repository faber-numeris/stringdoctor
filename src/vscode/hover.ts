// Hover provider decoding timestamps, Base64, URL-encoding, hex, colors, JWTs, and UUIDs locally.
// Example: hovering an epoch or JWT shows formatted UTC/local/relative or claims + offline warning.
import * as vscode from 'vscode';
import { readSettings } from './settings';

const MAX_CANDIDATE_CHARS = 4096;

function selectionTarget(document: vscode.TextDocument, position: vscode.Position): InspectionTarget | undefined {
  const editor = vscode.window.activeTextEditor;
  const activeSel = editor?.document === document ? editor.selection : undefined;
  if (activeSel === undefined || activeSel.isEmpty || !activeSel.contains(position)) {return undefined;}
  const selected = document.getText(activeSel);
  return selected.length <= MAX_CANDIDATE_CHARS
    ? { text: selected, offset: Math.floor(selected.length / 2), range: activeSel }
    : undefined;
}

interface InspectionTarget {
  readonly text: string;
  readonly offset: number;
  readonly range: vscode.Range;
}

function inspectionTarget(document: vscode.TextDocument, position: vscode.Position): InspectionTarget | undefined {
  const fromSelection = selectionTarget(document, position);
  if (fromSelection !== undefined) {return fromSelection;}
  const line = document.lineAt(position.line).text;
  if (line.length === 0 || line.length > MAX_CANDIDATE_CHARS) {return undefined;}
  return { text: line, offset: position.character, range: document.lineAt(position.line).range };
}

export function registerHoverProvider(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.languages.registerHoverProvider('*', {
      provideHover: async (document, position) => {
        const settings = readSettings();
        if (!settings.hover.enabled) {return undefined;}
        const target = inspectionTarget(document, position);
        if (target === undefined) {return undefined;}
        const { detectAtOffset } = await import('../core/detectors/registry.js');
        const match = detectAtOffset(target.text, target.offset, { toggles: settings.hover.detectors, nowMs: Date.now() });
        if (match === undefined) {return undefined;}
        const markdown = new vscode.MarkdownString();
        markdown.appendMarkdown(`**StringDoctor · ${match.decoded.label}**\n\n`);
        for (const detail of match.decoded.details) {markdown.appendMarkdown(`- \`${detail}\`\n`);}
        if (match.decoded.warning !== undefined) {markdown.appendMarkdown(`\n> ${match.decoded.warning}\n`);}
        const lineStart = target.range.start;
        const hoverRange = new vscode.Range(lineStart.line, lineStart.character + match.start, lineStart.line, lineStart.character + match.end);
        return new vscode.Hover(markdown, hoverRange);
      },
    }),
  );
}
