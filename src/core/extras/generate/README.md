# `src/core/extras/generate`

Pure, deterministic-capable generators (`generate.*`) that insert a distinct value at every caret using `Services.random` and `Services.now`.

## Files
- `ids.ts`: UUID v4, UUID v7, ULID, NanoID, random string.
- `fakeData.ts`: Lorem Ipsum and built-in wordlist name/email/address generators.
- `commands.ts`: Command definitions (`scope: 'cursor'`).

## How to add a generator
1. Implement the pure function `(random, ...)` returning `string` or `Result<string, string>`.
2. Add a `define(...)` entry in `commands.ts` and a seeded test in `test/core/extras/generate.test.ts`.
3. Run `pnpm gen` to register the new command.
