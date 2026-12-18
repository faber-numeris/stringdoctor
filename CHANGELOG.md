# Changelog

All notable changes to StringDoctor will be documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/) and [Conventional Commits](https://www.conventionalcommits.org/).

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
