// Reads VS Code configuration (`stringdoctor.*`) into typed core and UI settings.
// Example: readSettings() -> { core: DEFAULT_SETTINGS, ui: {...}, customActions: [...] }.
import * as vscode from 'vscode';
import type { AcronymMode } from '../core/case/formats';
import { DEFAULT_SETTINGS, type EmptySelectionBehavior, type Settings, type TimestampUnit } from '../core/settings';

export interface CustomCaseAction {
  readonly id: string;
  readonly title: string;
  readonly cycle: readonly string[];
}

export interface UiSettings {
  readonly contextMenu: boolean;
  readonly statusBar: boolean;
  readonly grepHistorySize: number;
}

export interface ExtensionSettings {
  readonly core: Settings;
  readonly ui: UiSettings;
  readonly customActions: readonly CustomCaseAction[];
}

const DEFAULT_GREP_HISTORY_SIZE = 20;

function isCustomAction(value: unknown): value is CustomCaseAction {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['id'] === 'string' &&
    candidate['id'].trim() !== '' &&
    typeof candidate['title'] === 'string' &&
    Array.isArray(candidate['cycle']) &&
    candidate['cycle'].every((item) => typeof item === 'string')
  );
}

function readCustomActions(config: vscode.WorkspaceConfiguration): readonly CustomCaseAction[] {
  const raw = config.get<unknown>('case.customActions', []);
  return Array.isArray(raw) ? raw.filter(isCustomAction) : [];
}

function readCoreSettings(config: vscode.WorkspaceConfiguration): Settings {
  return {
    caseCycle: config.get<readonly string[]>('case.cycle', DEFAULT_SETTINGS.caseCycle),
    caseAcronyms: config.get<AcronymMode>('case.acronyms', DEFAULT_SETTINGS.caseAcronyms),
    sortMode: config.get<Settings['sortMode']>('sort.mode', DEFAULT_SETTINGS.sortMode),
    sortLocale: config.get<string>('sort.locale', DEFAULT_SETTINGS.sortLocale),
    sortNumeric: config.get<boolean>('sort.numeric', DEFAULT_SETTINGS.sortNumeric),
    incrementStep: config.get<number>('increment.step', DEFAULT_SETTINGS.incrementStep),
    incrementDecimals: config.get<boolean>('increment.decimals', DEFAULT_SETTINGS.incrementDecimals),
    timestampUnit: config.get<TimestampUnit>('timestamp.unit', DEFAULT_SETTINGS.timestampUnit),
    base64UrlSafe: config.get<boolean>('encode.base64UrlSafe', DEFAULT_SETTINGS.base64UrlSafe),
    emptySelection: config.get<EmptySelectionBehavior>('emptySelection.behavior', DEFAULT_SETTINGS.emptySelection),
  };
}

export function readSettings(): ExtensionSettings {
  const config = vscode.workspace.getConfiguration('stringdoctor');
  return {
    core: readCoreSettings(config),
    ui: {
      contextMenu: config.get<boolean>('ui.contextMenu', true),
      statusBar: config.get<boolean>('ui.statusBar', false),
      grepHistorySize: config.get<number>('grep.historySize', DEFAULT_GREP_HISTORY_SIZE),
    },
    customActions: readCustomActions(config),
  };
}
