// Command table for JSON <-> YAML; kept in its own module so the `yaml` dependency loads lazily.
// Example: 'filter.jsonYaml' converts in whichever direction matches the selected text.
import { type Command, perText } from '../command';
import { toggleJsonYaml } from './yaml';

export const FILTER_YAML_COMMANDS: readonly Command[] = [
  {
    id: 'filter.jsonYaml',
    title: 'JSON <-> YAML',
    group: 'filter',
    scope: 'document',
    run: perText((text) => toggleJsonYaml(text)),
  },
];
