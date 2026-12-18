import * as fc from 'fast-check';
import type { Command, RunContext } from '../src/core/command';
import { DEFAULT_SETTINGS, type Settings } from '../src/core/settings';
import { createSeededRandom } from '../src/core/services/seededRandom';
import type { HashProvider } from '../src/core/services/services';

const unavailableHash: HashProvider = {
  hashHex: () => {
    throw new Error('hash provider not configured in this test');
  },
};

export function makeContext(overrides: Partial<Settings> = {}, args: Record<string, string> = {}, hash = unavailableHash): RunContext {
  return {
    settings: { ...DEFAULT_SETTINGS, ...overrides },
    services: { hash, random: createSeededRandom(42), now: () => 0 },
    tabSize: 4,
    args,
  };
}

/** Returns a runner giving per-target outputs ('ERR:<message>' for failures). */
export function createRunner(commands: readonly Command[], context = makeContext()) {
  return (id: string, input: string[]): string[] => {
    const command = commands.find((candidate) => candidate.id === id);
    if (command === undefined) throw new Error(`unknown command ${id}`);
    return command.run(input, context).map((outcome) => (outcome.ok ? outcome.value : `ERR:${outcome.error}`));
  };
}

/** Runs a synchronous fast-check property (assert's return type is a union with Promise). */
export function checkProperty(property: Parameters<typeof fc.assert>[0]): void {
  void fc.assert(property);
}
