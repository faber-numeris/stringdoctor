# `core/case`

Declarative case formats (`camelCase`, `snake_case`, `kebab-case`, `Spring Boot` env, etc.), cycle switching, toggles, Title Case, and Invert Case.

## Add a new case format
1. Append an entry to `CASE_FORMATS` in `formats.ts` (separator, first/rest word casing, acronym rule).
2. Add a direct or toggle entry in `commands.ts` (`CASE_COMMANDS`) if desired.
3. Add cases in `test/core/switchCase.test.ts` and run `pnpm gen`.
