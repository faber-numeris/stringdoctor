// Desktop RuntimeServices backed by node:crypto (lazy hash provider + CSPRNG).
// Example: nodeRuntimeServices.random.nextFloat() returns a uniform float in [0, 1).
import { randomBytes } from 'node:crypto';
import type { RuntimeServices } from './runtimeServices';

const UINT32_BYTES = 4;
const UINT32_RANGE = 0x1_0000_0000;

function nextCryptoFloat(): number {
  const value = randomBytes(UINT32_BYTES).readUInt32BE(0);
  return value / UINT32_RANGE;
}

export const nodeRuntimeServices: RuntimeServices = {
  loadHashProvider: async () => (await import('../hash/nodeHash.js')).nodeHashProvider,
  random: { nextFloat: nextCryptoFloat },
  now: () => Date.now(),
};
