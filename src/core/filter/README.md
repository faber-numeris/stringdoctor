# `core/filter`

Grep / inverted grep / group-by-grep, duplicate removal, empty-line removal, whitespace trimming, delimiter join/split, JSON minification, and lazy JSON <-> YAML.

## Add a new filter command
1. Add the pure line or text transform in `lineFilters.ts` or `whitespace.ts`.
2. Register the command in `commands.ts` (or `yamlCommands.ts` if it depends on `yaml`).
3. Add unit tests in `test/core/filter.test.ts` and run `pnpm gen`.
