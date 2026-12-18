import { describe, expect, it } from 'vitest';
import type { HashAlgorithm } from '../../src/core/services/services';
import { nodeRuntimeServices } from '../../src/vscode/services/nodeServices';
import { webRuntimeServices } from '../../src/vscode/services/webServices';

const ALGORITHMS: readonly HashAlgorithm[] = ['md5', 'sha1', 'sha256', 'sha512', 'sha3-256', 'sha3-512'];

describe('runtime services', () => {
  it.each([
    ['desktop', nodeRuntimeServices],
    ['web', webRuntimeServices],
  ])('%s random source produces uniform floats in [0, 1)', (_name, runtime) => {
    for (let index = 0; index < 20; index += 1) {
      const value = runtime.random.nextFloat();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
    expect(runtime.now()).toBeGreaterThan(0);
  });

  it('lazy-loads desktop and web hash providers with identical output', async () => {
    const [nodeHash, webHash] = await Promise.all([
      nodeRuntimeServices.loadHashProvider(),
      webRuntimeServices.loadHashProvider(),
    ]);
    for (const algorithm of ALGORITHMS) {
      expect(webHash.hashHex(algorithm, 'stringdoctor')).toBe(nodeHash.hashHex(algorithm, 'stringdoctor'));
    }
  });
});
