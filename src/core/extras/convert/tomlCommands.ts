// Lazy command module for JSON <-> TOML so `smol-toml` stays in its own bundle chunk.
import { type Command, perText } from '../../command';
import { toggleJsonToml } from './toml';

export const CONVERT_TOML_COMMANDS: readonly Command[] = [
  { id: 'convert.jsonToml', title: 'JSON <-> TOML', group: 'convert', scope: 'document', run: perText(toggleJsonToml) },
];
