# `core/misc`

Grapheme-aware letter reversal, word/character/line/token/selection swaps, quote cycling/straightening/educating, path separator toggling, and CamelHumps boundaries.

## Add a new misc transform
1. Implement the pure helper in `swap.ts`, `quotes.ts`, or a sibling module.
2. Add a command entry in `commands.ts` (`MISC_COMMANDS`) with its scope (`selection`, `quoted`, `line`, or `multi`).
3. Add unit tests in `test/core/misc.test.ts` and run `pnpm gen`.
