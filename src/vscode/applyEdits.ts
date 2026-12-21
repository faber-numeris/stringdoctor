// Applies a planned edit set to a VS Code TextEditor in one atomic edit() call.
// Example: applyEditPlan(editor, plan) converts '\n' -> document EOL, restores selections and warns once if skipped.
import * as vscode from 'vscode';
import { describeSummary, type EditPlan } from '../core/text/editPlan';
import { eolStringOf, toVsCodeRange, toVsCodeSelection } from './selectionModel';

export async function applyEditPlan(editor: vscode.TextEditor, plan: EditPlan): Promise<boolean> {
  if (plan.edits.length > 0) {
    const eol = eolStringOf(editor.document);
    const applied = await editor.edit((builder) => {
      for (const edit of plan.edits) {
        const text = eol === '\n' ? edit.newText : edit.newText.replaceAll('\n', eol);
        builder.replace(toVsCodeRange(edit.range), text);
      }
    });
    if (!applied) {return false;}
    editor.selections = plan.selections.map(toVsCodeSelection);
  }
  const warning = describeSummary(plan.summary);
  if (warning !== undefined) {void vscode.window.showWarningMessage(warning);}
  return true;
}
