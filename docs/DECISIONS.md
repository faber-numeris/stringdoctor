# Decisions (ADR style)

## 001 pnpm via `npx pnpm@9`
Context: pnpm was not installed globally. Decision: pin `packageManager: pnpm@9.15.9`; invoke via corepack/npx. Consequence: no global installs needed.

## 002 TypeScript 5.x, not 7
Context: typescript-eslint peers `<6.1`. Decision: pin `typescript@5`. Consequence: revisit when typescript-eslint supports newer majors.

## 003 Case detection by round-trip
Context: need "detect current format" for cycle/toggle. Decision: a format matches when re-rendering the text in it changes nothing. Consequence: one declarative table drives both rendering and detection; ambiguous inputs (`foo`) match the first format in the cycle.

## 004 Brackets are separators, dropped at the edges
Context: Spring env example `my.some-property[0]` -> `MY_SOME_PROPERTY_0`. Decision: `[` `]` split words and are not preserved as leading/trailing separators. Consequence: `a[0]` -> `a_0` in all formats.

## 005 Spring Boot env format renders like SCREAMING_SNAKE
Decision: separate id/title, identical rendering (the tokenizer already handles `.`, `-`, `[]`).

## 006 Justified lint suppression: Unicode range table
Context: `no-magic-numbers` flags every bound in the East-Asian-width range table. Decision: one scoped `eslint-disable`/`enable` pair in `core/text/width.ts`, with reason. Consequence: this is the only suppression in the repo; list new ones here.

## 007 Command contract: per-item outcomes
Context: "N of M selections skipped" needs per-target failures; recipes need uniform steps. Decision: `CommandRun = (texts, context) => Outcome[]` (same length as input), scopes `selection|line|document|multi|subselection`. Consequence: one signature serves menu commands, recipe steps and tests.

## 008 Subselection scope
Context: sort/dedupe/align by *part* of a line need the lines plus key columns. Decision: scope `subselection` passes full lines and `context.keys`; an empty output for a non-empty line means "delete the line". Consequence: pure functions stay free of editor concepts.

## 009 Lossless JSON AST instead of JSON.parse
Context: JSON sort/minify must not corrupt numbers beyond 2^53 or rewrite escapes. Decision: small hand-written parser/printer (`core/json`) keeping raw number/string text. Consequence: ~150 lines of code, exact round trips, precise line/column errors.

## 010 Dependencies
- `yaml`: JSON<->YAML (spec-mandated). `@noble/hashes`: hashes on web (spec-mandated). `smol-toml`: JSON<->TOML in Phase 3 extras (spec-mandated). All load lazily.

## 011 Table output format
Cells are padded then joined by `separator + " "` (or a single space for space/tab separators); rows shorter than the widest keep only their own cells.

## 012 "Keep only duplicate lines" keeps every occurrence
Lines appearing at least twice are all kept, in original order.

## 013 Desktop CJS shim + ESM lazy chunks
Context: VS Code loads the extension `main` via CommonJS `require()`, while dynamic `import()` splitting in esbuild requires `format: 'esm'`. Decision: emit a 3-line CJS wrapper at `dist/extension.js` that calls `import('./node/extension.mjs')`, and bundle desktop into `dist/node/` with `splitting: true`. Consequence: activation loads only ~12.6 KB, and `yaml`, `@noble/hashes`, prompts, Quick Pick and each command group stay true lazy chunks on disk.

## 014 Lossless CSV <-> JSON string cells
Context: Converting CSV to JSON can coerce `"01234"` to a number or preserve the exact string. Decision: CSV -> JSON keeps header-keyed cell values as strings (`""` for missing trailing cells), and JSON -> CSV formats primitives/JSON-serialized nested values symmetrically. Consequence: leading zeros and postal/ID codes never corrupt on round-trip.

