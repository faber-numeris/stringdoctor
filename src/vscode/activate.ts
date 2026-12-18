// Shared extension activation: creates status bar and registers commands without loading core handlers.
// Example: activateExtension(context, nodeRuntimeServices) completes in a few milliseconds.
import type * as vscode from 'vscode';
import { registerCommands } from './commandRegistry';
import type { RuntimeServices } from './services/runtimeServices';
import { readSettings } from './settings';
import { createStatusBar } from './statusBar';

export function activateExtension(context: vscode.ExtensionContext, runtime: RuntimeServices): void {
  const statusBar = createStatusBar(readSettings().ui.statusBar);
  context.subscriptions.push(statusBar);
  registerCommands(context, runtime, statusBar);
}
