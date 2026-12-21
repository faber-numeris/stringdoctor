// Runtime capability provider for VS Code adapters (desktop vs web).
// Example: runtime.loadHashProvider() dynamically loads node:crypto or @noble/hashes on first encode run.
import type { HashProvider, RandomSource } from '../../core/services/services';

export interface RuntimeServices {
  readonly loadHashProvider: () => Promise<HashProvider>;
  readonly random: RandomSource;
  readonly now: () => number;
}
