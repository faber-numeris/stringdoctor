# `src/core/extras/util`

Developer text utilities (`util.*`): cron explainer, binary/px/base/duration unit converters, comment-aware line reflow, and per-line prefix/suffix.

## Files
- `cron.ts`: Standard 5-field cron parser and plain-language formatter.
- `units.ts`: `toggleBytes`, `togglePxRem`, `convertBase`, `toggleDuration`.
- `lines.ts`: `reflowLines` (comment-prefix aware) and `affixLines`.
- `commands.ts`: Command table.

## How to add a utility
1. Add a pure function in the matching file returning `string` or `Result<string>`.
2. Register the command in `commands.ts` and test it in `test/core/extras/util.test.ts`.
3. Run `pnpm gen`.
