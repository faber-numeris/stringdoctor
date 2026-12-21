// Lazy dynamic-import table for Phase 3 extras modules (keeps activation and core bundle isolated).
// Example: await loadExtrasModule('extras.generate') -> GENERATE_COMMANDS.
import type { Command } from '../command';

export const EXTRAS_MODULE_KEYS = [
  'extras.convert',
  'extras.convertToml',
  'extras.generate',
  'extras.list',
  'extras.util',
] as const;

export type ExtrasModuleKey = (typeof EXTRAS_MODULE_KEYS)[number];

const LOADERS: Readonly<Record<ExtrasModuleKey, () => Promise<readonly Command[]>>> = {
  'extras.convert': async () => (await import('./convert/commands.js')).CONVERT_COMMANDS,
  'extras.convertToml': async () => (await import('./convert/tomlCommands.js')).CONVERT_TOML_COMMANDS,
  'extras.generate': async () => (await import('./generate/commands.js')).GENERATE_COMMANDS,
  'extras.list': async () => (await import('./list/commands.js')).LIST_COMMANDS,
  'extras.util': async () => (await import('./util/commands.js')).UTIL_COMMANDS,
};

export function loadExtrasModule(key: ExtrasModuleKey): Promise<readonly Command[]> {
  return LOADERS[key]();
}
