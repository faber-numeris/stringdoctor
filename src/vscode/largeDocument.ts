// Runs large-document transforms inside vscode.window.withProgress with async yields and cancellation.
// Example: executeTargetsWithYield({ command, targets, context }) yields every ~50 ms on >5 MB documents.
import * as vscode from 'vscode';
import type { Command, Outcome, RunContext } from '../core/command';
import type { Target } from '../core/text/targets';

const LARGE_DOCUMENT_CHARS = 2_500_000; // ~5 MB in UTF-16 code units
const YIELD_INTERVAL_MS = 50;

export interface ExecuteRequest {
  readonly command: Command;
  readonly targets: readonly Target[];
  readonly context: RunContext;
}

function yieldTick(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

function totalCharacters(targets: readonly Target[]): number {
  return targets.reduce((sum, target) => sum + target.text.length, 0);
}

async function runBatched(request: ExecuteRequest, token: vscode.CancellationToken): Promise<readonly Outcome[] | undefined> {
  const { command, targets, context } = request;
  if (command.scope === 'multi' || targets.length <= 1) {
    await yieldTick();
    return token.isCancellationRequested ? undefined : command.run(targets.map((target) => target.text), context);
  }
  return runPerTargetBatches(request, token);
}

async function runPerTargetBatches(request: ExecuteRequest, token: vscode.CancellationToken): Promise<readonly Outcome[] | undefined> {
  const { command, targets, context } = request;
  const outcomes: Outcome[] = [];
  let lastYield = Date.now();
  for (const target of targets) {
    if (token.isCancellationRequested) {return undefined;}
    const [result] = command.run([target.text], context);
    if (result !== undefined) {outcomes.push(result);}
    if (Date.now() - lastYield >= YIELD_INTERVAL_MS) {
      await yieldTick();
      lastYield = Date.now();
    }
  }
  return outcomes;
}

export async function runWithProgressIfLarge(request: ExecuteRequest): Promise<readonly Outcome[] | undefined> {
  const { command, targets, context } = request;
  if (totalCharacters(targets) < LARGE_DOCUMENT_CHARS) {
    return command.run(targets.map((target) => target.text), context);
  }
  return vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: `StringDoctor: ${command.title}`, cancellable: true },
    async (_progress, token) => runBatched(request, token),
  );
}
