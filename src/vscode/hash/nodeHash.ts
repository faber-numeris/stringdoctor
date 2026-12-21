// Desktop HashProvider backed by node:crypto.
// Example: nodeHashProvider.hashHex('sha256', 'abc') -> 'ba7816bf...'.
import { createHash } from 'node:crypto';
import type { HashProvider } from '../../core/services/services';

export const nodeHashProvider: HashProvider = {
  hashHex: (algorithm, text) => createHash(algorithm).update(text, 'utf8').digest('hex'),
};
