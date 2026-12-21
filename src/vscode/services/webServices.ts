// Web RuntimeServices backed by Web Crypto and @noble/hashes (lazy loaded).
// Example: webRuntimeServices.random.nextFloat() returns a uniform float in [0, 1).
import type { RuntimeServices } from './runtimeServices';

const UINT32_RANGE = 0x1_0000_0000;

function nextWebCryptoFloat(): number {
  const buffer = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buffer);
  return (buffer[0] ?? 0) / UINT32_RANGE;
}

export const webRuntimeServices: RuntimeServices = {
  loadHashProvider: async () => (await import('../hash/webHash.js')).webHashProvider,
  random: { nextFloat: nextWebCryptoFloat },
  now: () => Date.now(),
};
