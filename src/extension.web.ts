// Web extension entry point (vscode.dev / github.dev browser host).
import type * as vscode from 'vscode';
import { activateExtension } from './vscode/activate';
import { webRuntimeServices } from './vscode/services/webServices';

export function activate(context: vscode.ExtensionContext): void {
  activateExtension(context, webRuntimeServices);
}

export function deactivate(): void {
  // All subscriptions live in context.subscriptions and are disposed automatically.
}
