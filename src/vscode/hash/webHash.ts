// Web HashProvider backed by @noble/hashes (pure JS, works in the browser extension host).
// Example: webHashProvider.hashHex('md5', '') -> 'd41d8cd98f00b204e9800998ecf8427e'.
import { md5, sha1 } from '@noble/hashes/legacy.js';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import { sha3_256, sha3_512 } from '@noble/hashes/sha3.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import type { HashAlgorithm, HashProvider } from '../../core/services/services';

const FUNCTIONS: Readonly<Record<HashAlgorithm, (input: Uint8Array) => Uint8Array>> = {
  md5, sha1, sha256, sha512, 'sha3-256': sha3_256, 'sha3-512': sha3_512,
};

export const webHashProvider: HashProvider = {
  hashHex: (algorithm, text) => bytesToHex(FUNCTIONS[algorithm](utf8ToBytes(text))),
};
