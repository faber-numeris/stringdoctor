// Shared extension activation: creates status bar, preview, providers and registers commands lazily.
// Example: activateExtension(context, nodeRuntimeServices) completes in a few milliseconds.
import type * as vscode from 'vscode';
import { registerCodeActionProvider } from './codeActions';
import { registerCommands } from './commandRegistry';
import { registerHoverProvider } from './hover';
import { createPreviewController } from './preview';
import type { RuntimeServices } from './services/runtimeServices';
import { readSettings } from './settings';
import { createStatusBar } from './statusBar';

export function activateExtension(context: vscode.ExtensionContext, runtime: RuntimeServices): void {
  const statusBar = createStatusBar(readSettings().ui.statusBar);
  const preview = createPreviewController();
  context.subscriptions.push(statusBar, preview);
  registerCommands({ context, runtime, statusBar, preview });
  registerHoverProvider(context);
  registerCodeActionProvider(context);
}
