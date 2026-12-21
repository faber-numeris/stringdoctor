// Injected capabilities so core stays deterministic and platform independent.
// Example: tests pass a seeded RandomSource and a fixed clock.
export type HashAlgorithm = 'md5' | 'sha1' | 'sha256' | 'sha512' | 'sha3-256' | 'sha3-512';

export interface HashProvider {
  /** Lowercase hex digest of the UTF-8 bytes of `text`. */
  readonly hashHex: (algorithm: HashAlgorithm, text: string) => string;
}

export interface RandomSource {
  /** Uniform float in [0, 1). */
  readonly nextFloat: () => number;
}

export interface Services {
  readonly hash: HashProvider;
  readonly random: RandomSource;
  readonly now: () => number;
}
