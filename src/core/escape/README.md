# `core/escape`

Data-driven backslash escaping/unescaping (Java, JS, C#, JSON, PHP), HTML/XML entities, SQL/C# quoting, and Unicode normalization/diacritics.

## Add a new escape language
1. Define its spec in `backslashLanguages.ts` or add its codec in a sibling file.
2. Register it in `ESCAPE_LANGUAGES` in `languages.ts` (escape, unescape, and toggle commands are generated automatically).
3. Add round-trip `fast-check` assertions in `test/core/escape.test.ts` and run `pnpm gen`.
