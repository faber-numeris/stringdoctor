# `core/extras/convert`

Pure converters (`JSON -> Go/TS/Zod`, `JSON <-> TOML/CSV`, `Query <-> JSON`, `cURL <-> fetch/Go`, `.env <-> JSON/K8s`).

## Add a new converter
1. Implement a pure `string -> Result<string>` module in this folder.
2. Add its entry to `CONVERT_COMMANDS` in `commands.ts` (or a sibling lazy module if it adds a dependency).
3. Add a `.in` / `.out` golden test pair in `test/golden/convert/` and run `pnpm gen`.
