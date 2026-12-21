# `src/core/extras/list`

Bidirectional conversions between plain lines/comma/whitespace lists and language literals (`JSON`, Go `[]string`, SQL `IN`, Python `list`/`tuple`).

## Files
- `parseQuotedList.ts`: Tiny character scanner and escaper for quoted literals.
- `listConvert.ts`: Auto-detecting `parseListItems` and formatters (`quoteForLanguage` picks `'` vs `"`).
- `commands.ts`: Command table (`list.*`, `scope: 'document'`).

## How to add a format
1. Add a parser branch in `parseListItems` and a `to*` formatter in `listConvert.ts`.
2. Register `listCommand(...)` in `commands.ts` and test round-trips in `test/core/extras/list.test.ts`.
3. Run `pnpm gen`.
