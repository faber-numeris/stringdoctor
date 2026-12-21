# `core/numbers`

Exact `BigInt`-backed number stepping (preserving zero padding, signs, and decimals), duplicate-and-step, multi-cursor sequences, and duplicate-number disambiguation.

## Add a new numeric operation
1. Implement the pure transform in `operations.ts` using `arithmetic.ts` and `findNumbers.ts`.
2. Add the command entry in `commands.ts` (`NUMBERS_COMMANDS`).
3. Add edge-case and property tests in `test/core/numbers.test.ts` and run `pnpm gen`.
