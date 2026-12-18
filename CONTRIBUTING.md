# Contributing to StringDoctor

Thank you for contributing! Our codebase optimizes for **low mental load**: any developer should be able to read and understand a file in under two minutes.

## Engineering Principles

1. **Small, focused units** (enforced by ESLint):
   - Functions: target <= 15 lines, hard limit 25.
   - Files: target <= 150 lines, hard limit 250, one concept per file.
   - Complexity: cyclomatic complexity <= 8, nesting depth <= 3 (use early returns).
   - Parameters: <= 3 positional parameters (use an options object beyond 3; no boolean flag parameters).
   - No magic numbers: name constants and comment *why* they have that value.
2. **Readable naming & comments**:
   - Verbs for functions (`splitIntoWords`), questions for booleans (`isReadOnly`), nouns for types.
   - Comments explain **why**, never **what**. Every module begins with a short header (purpose, input/output example, edge cases).
3. **Pure core, thin VS Code shell**:
   - `src/core` has zero `vscode` or Node-only imports and returns `Result<T, E>` instead of throwing on user input.
   - Dependency direction is strictly one-way (`extension -> vscode -> core`), checked by `pnpm deps`.
4. **Data-driven & immutable**:
   - Declarative tables over giant `switch` statements; never mutate inputs.
5. **Generated metadata**:
   - Commands live in one registry; run `pnpm gen` after adding or renaming any command or setting, and keep `pnpm gen:check` passing.
6. **Tests & commits**:
   - Write table-driven unit tests (and `fast-check` property tests where round-trips apply) before implementing.
   - Keep `src/core` coverage >= 90%.
   - Use Conventional Commits (`feat(case): ...`, `fix(sort): ...`, `docs: ...`).

## Local Checks

```bash
pnpm gen:check
pnpm lint
pnpm typecheck
pnpm deps
pnpm knip
pnpm test
pnpm build
pnpm perf
```
