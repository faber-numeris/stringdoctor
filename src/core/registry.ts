// Lazy command registry: each module loads on first use, so activation only needs the generated index.
// Example: (await loadCommandModule('sort')) gives every sort command with its handler.
// Edge cases: `yaml` lives in its own module so the dependency stays a separate lazy chunk.
import type { Command } from './command';

export type ModuleKey = 'case' | 'escape' | 'encode' | 'numbers' | 'sort' | 'align' | 'filter' | 'filterYaml' | 'misc';

type Loader = () => Promise<readonly Command[]>;

const COMMAND_LOADERS: Readonly<Record<ModuleKey, Loader>> = {
  case: async () => (await import('./case/commands.js')).CASE_COMMANDS,
  escape: async () => (await import('./escape/commands.js')).ESCAPE_COMMANDS,
  encode: async () => (await import('./encode/commands.js')).ENCODE_COMMANDS,
  numbers: async () => (await import('./numbers/commands.js')).NUMBERS_COMMANDS,
  sort: async () => (await import('./sort/commands.js')).SORT_COMMANDS,
  align: async () => (await import('./align/commands.js')).ALIGN_COMMANDS,
  filter: async () => (await import('./filter/commands.js')).FILTER_COMMANDS,
  filterYaml: async () => (await import('./filter/yamlCommands.js')).FILTER_YAML_COMMANDS,
  misc: async () => (await import('./misc/commands.js')).MISC_COMMANDS,
};

export const MODULE_KEYS = Object.keys(COMMAND_LOADERS) as readonly ModuleKey[];

export async function loadCommandModule(key: ModuleKey): Promise<readonly Command[]> {
  return COMMAND_LOADERS[key]();
}
