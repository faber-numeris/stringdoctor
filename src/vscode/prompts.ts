// Collects user inputs required by a command: plain text, numbers, or grep patterns with history + case toggle.
// Example: collectInputs(cmd.inputs, context, 20) -> { pattern: '/err/i', ignoreCase: 'true' } or undefined if cancelled.
import * as vscode from 'vscode';
import type { InputSpec } from '../core/command';
import { validatePattern } from '../core/filter/pattern';

const GREP_HISTORY_KEY = 'stringdoctor.grepHistory';
const CASE_SENSITIVE_LABEL = 'Case sensitive';
const IGNORE_CASE_LABEL = 'Ignore case';

function readHistory(state: vscode.Memento): readonly string[] {
  return state.get<readonly string[]>(GREP_HISTORY_KEY, []);
}

async function saveHistory(state: vscode.Memento, pattern: string, maxSize: number): Promise<void> {
  if (maxSize <= 0 || pattern === '') {return;}
  const updated = [pattern, ...readHistory(state).filter((entry) => entry !== pattern)].slice(0, maxSize);
  await state.update(GREP_HISTORY_KEY, updated);
}

async function pickFromHistory(history: readonly string[]): Promise<string | undefined> {
  if (history.length === 0) {return '';}
  const newItem = '$(edit) Enter new pattern...';
  const picked = await vscode.window.showQuickPick([newItem, ...history], { placeHolder: 'Choose a recent pattern or enter a new one' });
  if (picked === undefined) {return undefined;}
  return picked === newItem ? '' : picked;
}

async function promptPattern(spec: InputSpec, state: vscode.Memento, historySize: number): Promise<Record<string, string> | undefined> {
  const history = readHistory(state);
  const initial = historySize > 0 ? await pickFromHistory(history) : '';
  if (initial === undefined) {return undefined;}
  const pattern = await vscode.window.showInputBox({ prompt: spec.prompt, value: initial, validateInput: validatePattern });
  if (pattern === undefined) {return undefined;}
  const caseChoice = await vscode.window.showQuickPick([CASE_SENSITIVE_LABEL, IGNORE_CASE_LABEL], { placeHolder: 'Pattern matching case sensitivity' });
  if (caseChoice === undefined) {return undefined;}
  await saveHistory(state, pattern, historySize);
  return { [spec.name]: pattern, ignoreCase: caseChoice === IGNORE_CASE_LABEL ? 'true' : 'false' };
}

export async function collectInputs(
  inputs: readonly InputSpec[],
  state: vscode.Memento,
  grepHistorySize: number,
): Promise<Record<string, string> | undefined> {
  const args: Record<string, string> = {};
  for (const spec of inputs) {
    if (spec.kind === 'pattern') {
      const patternArgs = await promptPattern(spec, state, grepHistorySize);
      if (patternArgs === undefined) {return undefined;}
      Object.assign(args, patternArgs);
      continue;
    }
    const value = await vscode.window.showInputBox({ prompt: spec.prompt, value: spec.defaultValue ?? '' });
    if (value === undefined) {return undefined;}
    args[spec.name] = value;
  }
  return args;
}
