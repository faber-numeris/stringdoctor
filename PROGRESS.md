# Progress

## Phase 1 (v1.0.0) — JetBrains Parity
- [x] Scaffold: tsconfig strict, ESLint size/complexity rules, dependency-cruiser, knip, vitest
- [x] `Result`, branded `LineNumber`, command contract, lazy registry, `scripts/gen.ts`
- [x] Tokenizer, display width, line helpers, selection model, minimal edit planner (`core/text`)
- [x] Case formats, cycle, toggles, direct conversions, Title Case, Invert case (`core/case`)
- [x] Escape / unescape / toggle for 12 languages + Unicode helpers (`core/escape`)
- [x] Hashes (desktop & web parity), URL, Base64, hex, timestamps (`core/encode`)
- [x] BigInt number increment/decrement, duplicate-step, sequence, unique numbers (`core/numbers`)
- [x] Stable sorts, fast ASCII natural keys, subselection, tokens, hierarchical, shuffle, JSON (`core/sort`)
- [x] Caret alignment, CSV table alignment, text alignment (`core/align`)
- [x] Grep family, whitespace/duplicate/empty filters, delimiter join/split, JSON minify, lazy JSON<->YAML (`core/filter`)
- [x] Grapheme reverse, swaps, quote cycle/swap/straighten/educate, path separators, CamelHumps (`core/misc`)
- [x] VS Code adapters, Quick Pick menu, keybindings, settings, context menu, status bar, desktop & web bundles
- [x] Integration tests (`@vscode/test-electron`, `@vscode/test-web`), CI/CD workflows, icon, VSIX packaging, docs

## Phase 2 (v1.1.0) — Power Features
- [x] Recipes engine & built-in recipes (`core/recipes`)
- [x] Rename-aware case switching
- [x] Case-preserving replace
- [x] Hover & code-action value decoders (`core/detectors`)
- [x] Preview mode (`vscode.diff`)
- [x] Multi-cursor helpers (`cursor.*`)

## Phase 3 (v1.2.0) — Extras
- [x] Converters (`convert.*`, Go struct, TS, Zod, TOML, CSV, query string, cURL, .env/K8s)
- [x] Generators (`generate.*`: UUID v4/v7, ULID, nanoid, random string, lorem, fake data)
- [x] List conversion (`list.*`, bidirectional + languageId quote defaults)
- [x] Utilities (`util.*`: cron explainer, bytes/px/radix/duration toggles, reflow, affix)
