# `core/align`

Column/table formatting, caret alignment, and left/center/right line alignment using East-Asian display width.

## Add a new alignment command
1. Add the pure transform in `table.ts` or `textAlign.ts` returning a string or `Result<string>`.
2. Register the command entry in `commands.ts` (`ALIGN_COMMANDS`).
3. Add table-driven tests in `test/core/align.test.ts` and run `pnpm gen`.
