// Desktop extension entry point (Node host).
import type * as vscode from 'vscode';
import { activateExtension } from './vscode/activate';
import { nodeRuntimeServices } from './vscode/services/nodeServices';

export function activate(context: vscode.ExtensionContext): void {
  activateExtension(context, nodeRuntimeServices);
}

export function deactivate(): void {
  // All subscriptions live in context.subscriptions and are disposed automatically.
}
