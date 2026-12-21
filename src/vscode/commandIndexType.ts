// Shape of one entry of the generated command index (see scripts/gen/collect.ts).
import type { CommandScope } from '../core/command';

export interface IndexedCommand {
  readonly id: string;
  readonly title: string;
  readonly group: string;
  /** Registry module holding the handler, or 'adapter' for editor-only commands. */
  readonly module: string;
  readonly scope: CommandScope | 'adapter';
  readonly hasInputs: boolean;
}
