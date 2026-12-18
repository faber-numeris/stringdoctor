// Plain-data view of the user settings consumed by core (adapter reads VS Code config into this).
// Example: DEFAULT_SETTINGS.sort.mode === 'natural'.
import { DEFAULT_CASE_CYCLE, type AcronymMode } from './case/formats';

export type SortMode = 'natural' | 'collator' | 'binary';
export type TimestampUnit = 'auto' | 'seconds' | 'milliseconds';
export type EmptySelectionBehavior = 'word' | 'line' | 'none';

export interface Settings {
  readonly caseCycle: readonly string[];
  readonly caseAcronyms: AcronymMode;
  readonly sortMode: SortMode;
  readonly sortLocale: string;
  readonly sortNumeric: boolean;
  readonly incrementStep: number;
  readonly incrementDecimals: boolean;
  readonly timestampUnit: TimestampUnit;
  readonly base64UrlSafe: boolean;
  readonly emptySelection: EmptySelectionBehavior;
}

export const DEFAULT_SETTINGS: Settings = {
  caseCycle: DEFAULT_CASE_CYCLE,
  caseAcronyms: 'preserve',
  sortMode: 'natural',
  sortLocale: '',
  sortNumeric: true,
  incrementStep: 1,
  incrementDecimals: true,
  timestampUnit: 'auto',
  base64UrlSafe: false,
  emptySelection: 'word',
};
