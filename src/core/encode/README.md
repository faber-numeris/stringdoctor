# `core/encode`

Hashing (via injected `HashProvider`), URL, Base64 (standard & URL-safe), hex, and ISO timestamp <-> epoch codecs.

## Add a new codec or hash
1. Implement the pure `string -> Result<string>` (or `string -> string`) function in `codecs.ts` or a sibling file.
2. Add the command entry to `ENCODE_COMMANDS` in `commands.ts` (and extend `HashAlgorithm` in `services/services.ts` for new hashes).
3. Add unit + round-trip property tests in `test/core/encode.test.ts` and run `pnpm gen`.
