# `core/cursor`

Pure helpers for multi-cursor operations: line distribution across cursors, regex match span extraction, and `{n:03}` line-number formatting.

## Add a multi-cursor helper
1. Implement the pure helper in `helpers.ts` (or a sibling file) returning arrays or `Result`.
2. Wire its command in `src/vscode/cursorActions.ts` and register it in `src/vscode/catalog.ts`.
3. Add unit tests in `test/core/cursor.test.ts` and run `pnpm gen`.
