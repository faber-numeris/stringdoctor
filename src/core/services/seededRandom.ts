// Deterministic RandomSource (mulberry32) for tests, seedable shuffles and golden files.
// Example: createSeededRandom(1).nextFloat() always yields the same sequence.
import type { RandomSource } from './services';

const INCREMENT = 0x6d2b79f5; // mulberry32 constant
// Bit-mixing constants of the mulberry32 algorithm; changing them changes every seeded sequence.
const SHIFT_FIRST = 15;
const SHIFT_SECOND = 7;
const OR_MASK = 61;
const SHIFT_FINAL = 14;
const UINT32_RANGE = 4294967296; // 2^32, maps the 32-bit result into [0, 1)

export function createSeededRandom(seed: number): RandomSource {
  let state = seed >>> 0;
  return {
    nextFloat: () => {
      state = (state + INCREMENT) >>> 0;
      let mixed = Math.imul(state ^ (state >>> SHIFT_FIRST), state | 1);
      mixed ^= mixed + Math.imul(mixed ^ (mixed >>> SHIFT_SECOND), mixed | OR_MASK);
      return ((mixed ^ (mixed >>> SHIFT_FINAL)) >>> 0) / UINT32_RANGE;
    },
  };
}
