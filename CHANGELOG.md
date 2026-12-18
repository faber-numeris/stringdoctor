# Changelog

All notable changes to StringDoctor will be documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/) and [Conventional Commits](https://www.conventionalcommits.org/).

## [1.2.0] - 2026-12-18

### Added
- **Converters (`convert.*`)**: Pure converters with golden tests for JSON -> Go struct (`omitempty`, pointer-for-optional, `time.Time`), JSON -> TypeScript interface, JSON -> Zod schema, lazy JSON <-> TOML (`smol-toml`), lossless RFC 4180 JSON <-> CSV, query string <-> JSON, cURL <-> `fetch()`, cURL -> Go `net/http`, `.env` <-> JSON, and `.env` -> sanitized Kubernetes `ConfigMap`/`Secret`.
- **Generators (`generate.*`)**: Multi-cursor-aware generators (one distinct value per caret in one atomic edit) for UUID v4, UUID v7, ULID, NanoID, random string (presets or custom charset), Lorem Ipsum (`words`/`sentences`/`paragraphs`), fake names, fake emails, and fake street addresses backed by injected `Services.random` and `Services.now`.
- **List conversion (`list.*`)**: Bidirectional converter between plain lines/comma/whitespace lists, JSON arrays, Go `[]string{...}`, SQL `IN (...)` (with `''` escaping), Python lists/tuples (picking `'` vs `"` from `document.languageId`), and comma-joined lines.
- **Utilities (`util.*`)**: Standard 5-field cron plain-language explainer, binary `bytes` <-> human size, `px` <-> `rem`, `BigInt` bin/oct/dec/hex radix converter, duration <-> seconds, comment-prefix-aware line reflow (`//`, `#`, `*`, `--`), and per-line prefix/suffix wrapping.
- **Lazy Extras Boundary**: All Phase 3 modules live in `src/core/extras/` behind `core-no-extras` in `.dependency-cruiser.cjs` and load dynamically via `src/core/extras/registry.ts`.

## [1.1.0] - 2026-12-18

### Added
- **Recipes (`recipes.*`)**: Pure pipeline engine (`stringdoctor.recipes`), JSON schema validation with diagnostics, 5 built-in recipes (`Clean ID list`, `Sorted unique lines`, `SQL IN-list from lines`, `JSON pretty to minified`, `Slugify`), *Run recipe...*, *Save last N actions as recipe*, and *Export/Import recipes as JSON*.
- **Rename-aware case switching (`case.switchAndRename`)**: Delegates to the language server's rename provider and falls back gracefully to a plain text edit.
- **Case-preserving replace (`case.replacePreservingCase`)**: Rewrites identifier occurrences in their matched casing across selection, current file, or workspace (with Refactor Preview confirmation).
- **Hover & code-action decoders**: Offline decoders for epoch timestamps (2000-2100), Base64, URL-encoded text, hex bytes, colors (`#hex`/`rgb`/`hsl`), JWTs (with offline security reminder), and UUIDs (including v1/v7 timestamps), controlled by `hover.enabled` and `hover.detectors`.
- **Preview mode**: `vscode.diff` + CodeLens Apply/Cancel for risky transforms (`ui.previewBeforeApply`, `filter.grepPreview`, `recipes.runPreview`, `case.replacePreservingCasePreview`).
- **Multi-cursor helpers (`cursor.*`)**: Paste clipboard lines across cursors, split selection into one cursor per line, one cursor per regex match, select regex matches in selection, and insert formatted line numbers (`{n:03}`).
- **Misc (`misc.wrap`)**: Wrap selections with custom prefix/suffix.

## [1.0.0] - 2026-12-18

### Added
- **Switch Case (`case.*`)**: 12 formats (`camelCase`, `PascalCase`, `snake_case`, `SCREAMING_SNAKE_CASE`, `kebab-case`, `KEBAB-UPPERCASE`, `dot.case`, `words lowercase`, `First word capitalized`, `Words Capitalized`, `Capitalized_Snake_Case`, `Spring Boot System Env Variable`), configurable cycle, 9 toggles, direct conversions, Title Case, Capitalize, lower/UPPER, Invert case, and dynamic `case.customActions`.
- **Escape / Unescape (`escape.*`)**: Escape, unescape, and auto-detect toggle for Java, JavaScript, C# (regular, verbatim, interpolated), HTML, JSON, XML, SQL (+ `LIKE`), PHP (single & double quoted), plus diacritics-to-ASCII, `\uXXXX` escapes, and Unicode NFC/NFD/NFKC/NFKD normalization.
- **Encode / Decode (`encode.*`)**: MD5, SHA-1, SHA-256, SHA-512, SHA3-256, SHA3-512 (identical across desktop and web), URL (+ form), Base64 (UTF-8 & URL-safe), Hex, and ISO timestamp <-> epoch.
- **Increment / Decrement (`numbers.*`)**: BigInt-backed stepping preserving zero padding/signs/decimals, step-by-N prompt, duplicate-and-step, multi-cursor sequences, and duplicate-number disambiguation.
- **Sort (`sort.*`)**: Natural / collator / binary modes, case-sensitive & insensitive asc/desc, reverse, seedable shuffle, by line length, hexadecimal, by subselection, token sort, hierarchical indentation sort, character shuffle, and lossless JSON key sort.
- **Align (`align.*`)**: Caret vertical alignment (tab-aware), CSV-aware table formatting with East-Asian display width and column sorting, and left/center/right line alignment.
- **Filter / Trim / Convert (`filter.*`)**: Grep / inverted grep / group-by-grep (plain or `/regex/flags`, history, case toggle), trim variants, whitespace collapse, remove duplicates (incl. subselection), keep duplicates, remove empty/consecutive empty lines, remove newlines, minify JSON, lazy JSON <-> YAML, join/split by delimiter.
- **Other (`misc.*`)**: Grapheme-aware reverse letters, swap words/characters/lines/tokens/selections, cycle & swap quotes with escape rebalancing, straighten/educate quotes, switch path separators, duplicate-and-replace, select all occurrences, and CamelHumps selection extend/shrink.
- **UI & Platforms**: Grouped Quick Pick menu (`Alt+M`), repeat last action (`Alt+Shift+M`), editor context submenu, optional status bar item, localization (`package.nls.json`), desktop (`node:crypto`) and web (`vscode.dev`) builds.
