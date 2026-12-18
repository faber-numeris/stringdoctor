# `core/sort`

Stable decorate-sort-undecorate line sorting (`natural`, `collator`, `binary`), fast ASCII natural keys, hierarchical indentation trees, subselection keys, token sorting, JSON key sorting, and Fisher-Yates shuffle.

## Add a new sort strategy
1. Implement the pure comparator or line transform in `lineSorts.ts` or a sibling file using `sortBy`.
2. Register the command in `commands.ts` (`SORT_COMMANDS`).
3. Add stability and edge-case tests in `test/core/sort.test.ts` and run `pnpm gen`.
