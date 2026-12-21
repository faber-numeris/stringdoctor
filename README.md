# StringDoctor

A fast, zero-telemetry string manipulation toolbox for VS Code (Desktop and Web).
Ports every feature of the JetBrains plugin [String Manipulation](https://plugins.jetbrains.com/plugin/2162-stringmanipulation) and extends it for modern developer workflows.

**Privacy:** StringDoctor collects no telemetry and makes no network requests. Your text never leaves your machine.

## Demos

- Switch Case & Multi-Cursor Cycle: `<!-- GIF placeholder: docs/media/switch-case.gif -->`
- Align to Table & Caret Column: `<!-- GIF placeholder: docs/media/align-table.gif -->`
- Hierarchical & JSON Key Sort: `<!-- GIF placeholder: docs/media/sort-json.gif -->`

## Keybindings

| Shortcut | Command | When |
| --- | --- | --- |
| `Alt+M` | `StringDoctor: Open Menu` (`stringdoctor.menu.open`) | `editorTextFocus && !editorReadonly` |
| `Alt+Shift+M` | `StringDoctor: Repeat last action` (`stringdoctor.menu.repeatLast`) | `editorTextFocus && !editorReadonly` |

All other commands are unbound by default and fully bindable in VS Code Keyboard Shortcuts.

## Commands

<!-- gen:commands:start -->
### Switch case

| Command | Id | Acts on |
| --- | --- | --- |
| Switch case | `stringdoctor.case.switch` | each selection |
| Toggle SCREAMING_SNAKE_CASE / camelCase | `stringdoctor.case.toggleScreamingCamel` | each selection |
| Toggle snake_case / camelCase | `stringdoctor.case.toggleSnakeCamel` | each selection |
| Toggle kebab-case / snake_case | `stringdoctor.case.toggleKebabSnake` | each selection |
| Toggle kebab-case / camelCase | `stringdoctor.case.toggleKebabCamel` | each selection |
| Toggle dot.case / camelCase | `stringdoctor.case.toggleDotCamel` | each selection |
| Toggle PascalCase / camelCase | `stringdoctor.case.togglePascalCamel` | each selection |
| Toggle words lowercase / camelCase | `stringdoctor.case.toggleLowerWordsCamel` | each selection |
| Toggle First word capitalized / camelCase | `stringdoctor.case.toggleFirstCapitalizedCamel` | each selection |
| Toggle Words Capitalized / camelCase | `stringdoctor.case.toggleCapitalizedWordsCamel` | each selection |
| To camelCase | `stringdoctor.case.toCamel` | each selection |
| To PascalCase | `stringdoctor.case.toPascal` | each selection |
| To snake_case | `stringdoctor.case.toSnake` | each selection |
| To kebab-case | `stringdoctor.case.toKebab` | each selection |
| To SCREAMING_SNAKE_CASE | `stringdoctor.case.toScreamingSnake` | each selection |
| To Capitalized_Snake_Case | `stringdoctor.case.toCapitalizedSnake` | each selection |
| To Spring Boot System Env Variable | `stringdoctor.case.toSpringBootEnv` | each selection |
| Capitalize | `stringdoctor.case.capitalize` | each selection |
| lower case | `stringdoctor.case.lower` | each selection |
| UPPER CASE | `stringdoctor.case.upper` | each selection |
| Invert case | `stringdoctor.case.invert` | each selection |
| Title Case | `stringdoctor.case.title` | each selection |
| Switch case and rename symbol | `stringdoctor.case.switchAndRename` | editor |
| Replace preserving case | `stringdoctor.case.replacePreservingCase` | editor |
| Replace preserving case (preview) | `stringdoctor.case.replacePreservingCasePreview` | editor |

### Escape / Unescape

| Command | Id | Acts on |
| --- | --- | --- |
| Escape Java | `stringdoctor.escape.java` | each selection |
| Unescape Java | `stringdoctor.escape.unescapeJava` | each selection |
| Toggle escape Java | `stringdoctor.escape.toggleJava` | each selection |
| Escape JavaScript | `stringdoctor.escape.javascript` | each selection |
| Unescape JavaScript | `stringdoctor.escape.unescapeJavascript` | each selection |
| Toggle escape JavaScript | `stringdoctor.escape.toggleJavascript` | each selection |
| Escape C# | `stringdoctor.escape.csharp` | each selection |
| Unescape C# | `stringdoctor.escape.unescapeCsharp` | each selection |
| Toggle escape C# | `stringdoctor.escape.toggleCsharp` | each selection |
| Escape C# verbatim | `stringdoctor.escape.csharpVerbatim` | each selection |
| Unescape C# verbatim | `stringdoctor.escape.unescapeCsharpVerbatim` | each selection |
| Toggle escape C# verbatim | `stringdoctor.escape.toggleCsharpVerbatim` | each selection |
| Escape C# interpolated | `stringdoctor.escape.csharpInterpolated` | each selection |
| Unescape C# interpolated | `stringdoctor.escape.unescapeCsharpInterpolated` | each selection |
| Toggle escape C# interpolated | `stringdoctor.escape.toggleCsharpInterpolated` | each selection |
| Escape HTML | `stringdoctor.escape.html` | each selection |
| Unescape HTML | `stringdoctor.escape.unescapeHtml` | each selection |
| Toggle escape HTML | `stringdoctor.escape.toggleHtml` | each selection |
| Escape JSON | `stringdoctor.escape.json` | each selection |
| Unescape JSON | `stringdoctor.escape.unescapeJson` | each selection |
| Toggle escape JSON | `stringdoctor.escape.toggleJson` | each selection |
| Escape XML | `stringdoctor.escape.xml` | each selection |
| Unescape XML | `stringdoctor.escape.unescapeXml` | each selection |
| Toggle escape XML | `stringdoctor.escape.toggleXml` | each selection |
| Escape SQL | `stringdoctor.escape.sql` | each selection |
| Unescape SQL | `stringdoctor.escape.unescapeSql` | each selection |
| Toggle escape SQL | `stringdoctor.escape.toggleSql` | each selection |
| Escape SQL LIKE | `stringdoctor.escape.sqlLike` | each selection |
| Unescape SQL LIKE | `stringdoctor.escape.unescapeSqlLike` | each selection |
| Toggle escape SQL LIKE | `stringdoctor.escape.toggleSqlLike` | each selection |
| Escape PHP double-quoted | `stringdoctor.escape.phpDouble` | each selection |
| Unescape PHP double-quoted | `stringdoctor.escape.unescapePhpDouble` | each selection |
| Toggle escape PHP double-quoted | `stringdoctor.escape.togglePhpDouble` | each selection |
| Escape PHP single-quoted | `stringdoctor.escape.phpSingle` | each selection |
| Unescape PHP single-quoted | `stringdoctor.escape.unescapePhpSingle` | each selection |
| Toggle escape PHP single-quoted | `stringdoctor.escape.togglePhpSingle` | each selection |
| Diacritics to ASCII | `stringdoctor.escape.diacriticsToAscii` | each selection |
| Non-ASCII to \uXXXX | `stringdoctor.escape.nonAsciiToUnicode` | each selection |
| \uXXXX to string | `stringdoctor.escape.unicodeToString` | each selection |
| Unicode normalize NFC | `stringdoctor.escape.normalizeNFC` | each selection |
| Unicode normalize NFD | `stringdoctor.escape.normalizeNFD` | each selection |
| Unicode normalize NFKC | `stringdoctor.escape.normalizeNFKC` | each selection |
| Unicode normalize NFKD | `stringdoctor.escape.normalizeNFKD` | each selection |

### Encode / Decode

| Command | Id | Acts on |
| --- | --- | --- |
| Hash MD5 | `stringdoctor.encode.md5` | each selection |
| Hash SHA-1 | `stringdoctor.encode.sha1` | each selection |
| Hash SHA-256 | `stringdoctor.encode.sha256` | each selection |
| Hash SHA-512 | `stringdoctor.encode.sha512` | each selection |
| Hash SHA3-256 | `stringdoctor.encode.sha3256` | each selection |
| Hash SHA3-512 | `stringdoctor.encode.sha3512` | each selection |
| URL encode | `stringdoctor.encode.urlEncode` | each selection |
| URL decode | `stringdoctor.encode.urlDecode` | each selection |
| URL encode (form, + for space) | `stringdoctor.encode.urlEncodeForm` | each selection |
| URL decode (form, + for space) | `stringdoctor.encode.urlDecodeForm` | each selection |
| Base64 encode | `stringdoctor.encode.base64Encode` | each selection |
| Base64 encode (URL-safe) | `stringdoctor.encode.base64EncodeUrlSafe` | each selection |
| Base64 decode | `stringdoctor.encode.base64Decode` | each selection |
| Hex encode | `stringdoctor.encode.hexEncode` | each selection |
| Hex decode | `stringdoctor.encode.hexDecode` | each selection |
| ISO timestamp <-> epoch | `stringdoctor.encode.timestamp` | each selection |

### Increment / Decrement

| Command | Id | Acts on |
| --- | --- | --- |
| Increment numbers | `stringdoctor.numbers.increment` | each selection |
| Decrement numbers | `stringdoctor.numbers.decrement` | each selection |
| Increment numbers by... | `stringdoctor.numbers.incrementBy` | each selection |
| Decrement numbers by... | `stringdoctor.numbers.decrementBy` | each selection |
| Duplicate and increment | `stringdoctor.numbers.duplicateIncrement` | whole lines |
| Duplicate and decrement | `stringdoctor.numbers.duplicateDecrement` | whole lines |
| Create sequence | `stringdoctor.numbers.createSequence` | all selections together |
| Increment duplicate numbers | `stringdoctor.numbers.incrementDuplicates` | all selections together |

### Sort

| Command | Id | Acts on |
| --- | --- | --- |
| Reverse lines | `stringdoctor.sort.reverseLines` | lines or whole document |
| Shuffle lines | `stringdoctor.sort.shuffleLines` | lines or whole document |
| Sort case-sensitive A→z | `stringdoctor.sort.caseSensitiveAsc` | lines or whole document |
| Sort case-sensitive z→A | `stringdoctor.sort.caseSensitiveDesc` | lines or whole document |
| Sort case-insensitive A→Z | `stringdoctor.sort.caseInsensitiveAsc` | lines or whole document |
| Sort case-insensitive Z→A | `stringdoctor.sort.caseInsensitiveDesc` | lines or whole document |
| Sort by line length ascending | `stringdoctor.sort.lengthAsc` | lines or whole document |
| Sort by line length descending | `stringdoctor.sort.lengthDesc` | lines or whole document |
| Sort hexadecimally | `stringdoctor.sort.hexadecimal` | lines or whole document |
| Sort by subselection | `stringdoctor.sort.bySubselection` | selected part of each line |
| Sort tokens | `stringdoctor.sort.tokens` | each selection |
| Hierarchical sort | `stringdoctor.sort.hierarchical` | lines or whole document |
| Shuffle characters | `stringdoctor.sort.shuffleCharacters` | each selection |
| Sort JSON keys | `stringdoctor.sort.json` | lines or whole document |

### Align

| Command | Id | Acts on |
| --- | --- | --- |
| Align carets in a column | `stringdoctor.align.carets` | selected part of each line |
| Format to columns / table | `stringdoctor.align.table` | lines or whole document |
| Align text left | `stringdoctor.align.textLeft` | lines or whole document |
| Align text center | `stringdoctor.align.textCenter` | lines or whole document |
| Align text right | `stringdoctor.align.textRight` | lines or whole document |

### Filter / Remove / Trim / Convert

| Command | Id | Acts on |
| --- | --- | --- |
| Grep | `stringdoctor.filter.grep` | lines or whole document |
| Inverted grep | `stringdoctor.filter.invertedGrep` | lines or whole document |
| Group by grep | `stringdoctor.filter.groupByGrep` | lines or whole document |
| Trim | `stringdoctor.filter.trim` | whole lines |
| Trim trailing whitespace | `stringdoctor.filter.trimTrailing` | whole lines |
| Trim leading whitespace | `stringdoctor.filter.trimLeading` | whole lines |
| Collapse whitespace runs | `stringdoctor.filter.collapseWhitespace` | each selection |
| Remove all spaces | `stringdoctor.filter.removeSpaces` | each selection |
| Remove all newlines | `stringdoctor.filter.removeNewlines` | lines or whole document |
| Minify JSON | `stringdoctor.filter.minifyJson` | lines or whole document |
| Remove duplicate lines | `stringdoctor.filter.removeDuplicates` | lines or whole document |
| Keep only duplicate lines | `stringdoctor.filter.keepOnlyDuplicates` | lines or whole document |
| Remove duplicates by subselection | `stringdoctor.filter.removeDuplicatesBySubselection` | selected part of each line |
| Remove empty lines | `stringdoctor.filter.removeEmptyLines` | lines or whole document |
| Remove consecutive empty lines | `stringdoctor.filter.removeConsecutiveEmptyLines` | lines or whole document |
| Join lines by delimiter | `stringdoctor.filter.joinByDelimiter` | lines or whole document |
| Split by delimiter into lines | `stringdoctor.filter.splitByDelimiter` | each selection |
| JSON <-> YAML | `stringdoctor.filter.jsonYaml` | lines or whole document |
| Grep (preview) | `stringdoctor.filter.grepPreview` | editor |

### Other

| Command | Id | Acts on |
| --- | --- | --- |
| Reverse letters | `stringdoctor.misc.reverseLetters` | each selection |
| Swap words | `stringdoctor.misc.swapWords` | whole lines |
| Swap characters | `stringdoctor.misc.swapCharacters` | each selection |
| Swap lines | `stringdoctor.misc.swapLines` | whole lines |
| Swap tokens | `stringdoctor.misc.swapTokens` | whole lines |
| Swap selections | `stringdoctor.misc.swapSelections` | all selections together |
| Cycle quotes " ' ` | `stringdoctor.misc.cycleQuotes` | each selection / quoted string |
| Swap quotes " <-> ' | `stringdoctor.misc.swapQuotes` | each selection / quoted string |
| Straighten quotes | `stringdoctor.misc.straightenQuotes` | each selection |
| Educate quotes | `stringdoctor.misc.educateQuotes` | each selection |
| Switch path separators | `stringdoctor.misc.switchPathSeparators` | each selection |
| Duplicate line/selection and replace | `stringdoctor.misc.duplicateAndReplace` | whole lines |
| Wrap with prefix / suffix | `stringdoctor.misc.wrap` | each selection |
| Select all occurrences for all carets | `stringdoctor.misc.selectAllOccurrences` | editor |
| Extend selection (CamelHumps) | `stringdoctor.misc.extendSelectionCamelHumps` | editor |
| Shrink selection (CamelHumps) | `stringdoctor.misc.shrinkSelectionCamelHumps` | editor |

### Recipes

| Command | Id | Acts on |
| --- | --- | --- |
| Run recipe... | `stringdoctor.recipes.run` | editor |
| Run recipe... (preview) | `stringdoctor.recipes.runPreview` | editor |
| Save last N actions as recipe | `stringdoctor.recipes.saveRecent` | editor |
| Export recipes as JSON | `stringdoctor.recipes.export` | editor |
| Import recipes from JSON | `stringdoctor.recipes.import` | editor |

### Multi-cursor

| Command | Id | Acts on |
| --- | --- | --- |
| Paste clipboard lines across cursors | `stringdoctor.cursor.pasteLines` | editor |
| Split selection into one cursor per line | `stringdoctor.cursor.splitToLines` | editor |
| One cursor per regex match in selection | `stringdoctor.cursor.splitByRegex` | editor |
| Select all regex matches in selection | `stringdoctor.cursor.selectRegexMatches` | editor |
| Insert line numbers / sequence | `stringdoctor.cursor.insertLineNumbers` | editor |

### Converters

| Command | Id | Acts on |
| --- | --- | --- |
| JSON -> Go struct | `stringdoctor.convert.jsonToGo` | lines or whole document |
| JSON -> TypeScript interface | `stringdoctor.convert.jsonToTs` | lines or whole document |
| JSON -> Zod schema | `stringdoctor.convert.jsonToZod` | lines or whole document |
| JSON <-> CSV | `stringdoctor.convert.jsonCsv` | lines or whole document |
| Query string <-> JSON | `stringdoctor.convert.queryJson` | lines or whole document |
| cURL <-> fetch() | `stringdoctor.convert.curlFetch` | lines or whole document |
| cURL -> Go net/http | `stringdoctor.convert.curlToGoHttp` | lines or whole document |
| .env <-> JSON | `stringdoctor.convert.envJson` | lines or whole document |
| .env -> Kubernetes ConfigMap | `stringdoctor.convert.envToK8sConfigMap` | lines or whole document |
| .env -> Kubernetes Secret | `stringdoctor.convert.envToK8sSecret` | lines or whole document |
| JSON <-> TOML | `stringdoctor.convert.jsonToml` | lines or whole document |

### Generators

| Command | Id | Acts on |
| --- | --- | --- |
| Generate UUID v4 | `stringdoctor.generate.uuidV4` | cursor |
| Generate UUID v7 | `stringdoctor.generate.uuidV7` | cursor |
| Generate ULID | `stringdoctor.generate.ulid` | cursor |
| Generate NanoID | `stringdoctor.generate.nanoid` | cursor |
| Generate random string… | `stringdoctor.generate.randomString` | cursor |
| Generate Lorem Ipsum… | `stringdoctor.generate.lorem` | cursor |
| Generate fake name | `stringdoctor.generate.fakeName` | cursor |
| Generate fake email | `stringdoctor.generate.fakeEmail` | cursor |
| Generate fake address | `stringdoctor.generate.fakeAddress` | cursor |

### List conversion

| Command | Id | Acts on |
| --- | --- | --- |
| List -> JSON array | `stringdoctor.list.toJsonArray` | lines or whole document |
| List -> Go []string | `stringdoctor.list.toGoSlice` | lines or whole document |
| List -> SQL IN (...) | `stringdoctor.list.toSqlIn` | lines or whole document |
| List -> Python list | `stringdoctor.list.toPythonList` | lines or whole document |
| List -> Python tuple | `stringdoctor.list.toPythonTuple` | lines or whole document |
| List -> comma-joined | `stringdoctor.list.toCommaJoined` | lines or whole document |
| List -> lines | `stringdoctor.list.toLines` | lines or whole document |

### Utilities

| Command | Id | Acts on |
| --- | --- | --- |
| Explain cron expression | `stringdoctor.util.explainCron` | each selection |
| Bytes <-> human size | `stringdoctor.util.toggleBytes` | each selection |
| px <-> rem | `stringdoctor.util.togglePxRem` | each selection |
| Integer -> binary (0b) | `stringdoctor.util.toBinary` | each selection |
| Integer -> octal (0o) | `stringdoctor.util.toOctal` | each selection |
| Integer -> decimal | `stringdoctor.util.toDecimal` | each selection |
| Integer -> hex (0x) | `stringdoctor.util.toHex` | each selection |
| Duration <-> seconds | `stringdoctor.util.toggleDuration` | each selection |
| Reflow / wrap lines… | `stringdoctor.util.reflowLines` | lines or whole document |
| Add prefix/suffix to lines… | `stringdoctor.util.affixLines` | whole lines |

<!-- gen:commands:end -->

## Settings

<!-- gen:settings:start -->
| Setting | Default | Description |
| --- | --- | --- |
| `stringdoctor.case.cycle` | `["camelCase","kebab-case","KEBAB-UPPERCASE","snake_case","SCREAMING_SNAKE_CASE","dot.case","words lowercase","First word capitalized","Words Capitalized","PascalCase"]` | Order of case formats used by "Switch case". Use format names such as camelCase or snake_case. |
| `stringdoctor.case.customActions` | `[]` | Custom switch-case commands: each gets its own command and menu entry, cycling through its own formats. |
| `stringdoctor.case.acronyms` | `"preserve"` | Keep acronyms upper-case in camelCase/PascalCase (preserve) or treat them like normal words (normalize). |
| `stringdoctor.sort.mode` | `"natural"` | Comparison used by sort commands: natural numbers, locale collator, or plain code-unit order. |
| `stringdoctor.sort.locale` | `""` | BCP 47 locale for sorting. Empty uses the editor locale. |
| `stringdoctor.sort.numeric` | `true` | Compare digit sequences numerically in collator mode. |
| `stringdoctor.increment.step` | `1` | Amount added by Increment / Decrement. |
| `stringdoctor.increment.decimals` | `true` | Treat 3.14 as one number instead of two integers. |
| `stringdoctor.timestamp.unit` | `"auto"` | Unit of epoch values in the timestamp converter. Auto detects seconds vs milliseconds. |
| `stringdoctor.encode.base64UrlSafe` | `false` | Use the URL-safe Base64 alphabet without padding when encoding. |
| `stringdoctor.grep.historySize` | `20` | Number of grep patterns remembered. |
| `stringdoctor.emptySelection.behavior` | `"word"` | What commands operate on when nothing is selected. |
| `stringdoctor.ui.contextMenu` | `true` | Show the StringDoctor submenu in the editor context menu. |
| `stringdoctor.ui.statusBar` | `false` | Show the last action in the status bar; click to repeat it. |
| `stringdoctor.ui.previewBeforeApply` | `false` | Open a diff preview before applying risky transforms. |
| `stringdoctor.recipes` | `[]` | Named pipelines of commands that register dynamically under Recipes. |
| `stringdoctor.hover.enabled` | `true` | Enable inline hover and Quick Fix decoders for encoded values. |
| `stringdoctor.hover.detectors` | `{"timestamp":true,"base64":true,"url":true,"hex":true,"color":true,"jwt":true,"uuid":true}` | Enable or disable individual value detectors for hover and code actions. |

<!-- gen:settings:end -->

## Recipes

Chain any StringDoctor commands into reusable non-interactive pipelines shared via `.vscode/settings.json`:

```json
"stringdoctor.recipes": [
  {
    "id": "team.clean-ids",
    "title": "Clean ID list",
    "steps": [
      { "op": "filter.trim" },
      { "op": "filter.removeEmptyLines" },
      { "op": "filter.removeDuplicates" },
      { "op": "sort.caseInsensitiveAsc" },
      { "op": "filter.joinByDelimiter", "args": { "delimiter": "," } }
    ]
  }
]
```

Built-in recipes shipped out of the box:
- **Clean ID list** (`stringdoctor.recipes.run.builtin.clean-ids`)
- **Sorted unique lines** (`stringdoctor.recipes.run.builtin.sorted-unique-lines`)
- **SQL IN-list from lines** (`stringdoctor.recipes.run.builtin.sql-in-list`)
- **JSON pretty to minified** (`stringdoctor.recipes.run.builtin.json-pretty-to-minified`)
- **Slugify** (`stringdoctor.recipes.run.builtin.slugify`)

## Hover & Code-Action Decoders

Hovering (or opening Quick Fix `Ctrl+.` / `Cmd+.`) on an epoch timestamp, Base64 string, URL-encoded value, hex byte sequence, CSS/hex color, JWT token, or UUID v1/v7 shows an offline decoded preview and a one-click **Replace with decoded value** action. Toggle individually via `stringdoctor.hover.detectors`.

## Migrating from the JetBrains plugin

<!-- gen:migration:start -->
| JetBrains action | StringDoctor command |
| --- | --- |
| Switch case | `stringdoctor.case.switch` |
| Toggle camelCase / PascalCase | `stringdoctor.case.togglePascalCamel` |
| Toggle camelCase / snake_case | `stringdoctor.case.toggleSnakeCamel` |
| Toggle camelCase / kebab-case | `stringdoctor.case.toggleKebabCamel` |
| Toggle kebab-case / snake_case | `stringdoctor.case.toggleKebabSnake` |
| Toggle camelCase / SCREAMING_SNAKE_CASE | `stringdoctor.case.toggleScreamingCamel` |
| Toggle camelCase / dot.case | `stringdoctor.case.toggleDotCamel` |
| To camelCase | `stringdoctor.case.toCamel` |
| To snake_case | `stringdoctor.case.toSnake` |
| To kebab-case | `stringdoctor.case.toKebab` |
| To SCREAMING_SNAKE_CASE | `stringdoctor.case.toScreamingSnake` |
| To Capitalized_Snake_Case | `stringdoctor.case.toCapitalizedSnake` |
| Capitalize | `stringdoctor.case.capitalize` |
| To lower case | `stringdoctor.case.lower` |
| To UPPER CASE | `stringdoctor.case.upper` |
| Invert case | `stringdoctor.case.invert` |
| Escape/Unescape Java | `stringdoctor.escape.toggleJava` |
| Escape/Unescape JavaScript | `stringdoctor.escape.toggleJavascript` |
| Escape/Unescape C# | `stringdoctor.escape.toggleCsharp` |
| Escape/Unescape HTML | `stringdoctor.escape.toggleHtml` |
| Escape/Unescape JSON | `stringdoctor.escape.toggleJson` |
| Escape/Unescape XML | `stringdoctor.escape.toggleXml` |
| Escape/Unescape SQL | `stringdoctor.escape.toggleSql` |
| Escape/Unescape PHP | `stringdoctor.escape.togglePhpDouble` |
| Convert diacritics (past) to ASCII | `stringdoctor.escape.diacriticsToAscii` |
| Non-ASCII to Unicode escapes | `stringdoctor.escape.nonAsciiToUnicode` |
| Unicode escapes to string | `stringdoctor.escape.unicodeToString` |
| Encode: MD5 / SHA-1 / SHA-256 | `stringdoctor.encode.sha256` |
| URL encode | `stringdoctor.encode.urlEncode` |
| URL decode | `stringdoctor.encode.urlDecode` |
| Base64 encode | `stringdoctor.encode.base64Encode` |
| Base64 decode | `stringdoctor.encode.base64Decode` |
| Timestamp to date / date to timestamp | `stringdoctor.encode.timestamp` |
| Increment / decrement numbers | `stringdoctor.numbers.increment` |
| Duplicate and increment | `stringdoctor.numbers.duplicateIncrement` |
| Create sequence | `stringdoctor.numbers.createSequence` |
| Increment duplicate numbers | `stringdoctor.numbers.incrementDuplicates` |
| Reverse lines | `stringdoctor.sort.reverseLines` |
| Shuffle lines | `stringdoctor.sort.shuffleLines` |
| Sort lines (case sensitive) | `stringdoctor.sort.caseSensitiveAsc` |
| Sort lines (case insensitive) | `stringdoctor.sort.caseInsensitiveAsc` |
| Sort by line length | `stringdoctor.sort.lengthAsc` |
| Sort hexadecimally | `stringdoctor.sort.hexadecimal` |
| Sort by subselection | `stringdoctor.sort.bySubselection` |
| Sort tokens | `stringdoctor.sort.tokens` |
| Hierarchical sort | `stringdoctor.sort.hierarchical` |
| Shuffle characters | `stringdoctor.sort.shuffleCharacters` |
| Align to column | `stringdoctor.align.carets` |
| Format to columns | `stringdoctor.align.table` |
| Align text | `stringdoctor.align.textRight` |
| Grep | `stringdoctor.filter.grep` |
| Inverted grep | `stringdoctor.filter.invertedGrep` |
| Group by grep | `stringdoctor.filter.groupByGrep` |
| Trim | `stringdoctor.filter.trim` |
| Remove duplicates | `stringdoctor.filter.removeDuplicates` |
| Keep only duplicate lines | `stringdoctor.filter.keepOnlyDuplicates` |
| Remove empty lines | `stringdoctor.filter.removeEmptyLines` |
| Remove all newlines | `stringdoctor.filter.removeNewlines` |
| Minify JSON | `stringdoctor.filter.minifyJson` |
| JSON <-> YAML | `stringdoctor.filter.jsonYaml` |
| Join lines | `stringdoctor.filter.joinByDelimiter` |
| Split lines | `stringdoctor.filter.splitByDelimiter` |
| Reverse letters | `stringdoctor.misc.reverseLetters` |
| Swap words / characters / lines / tokens | `stringdoctor.misc.swapWords` |
| Cycle quotes | `stringdoctor.misc.cycleQuotes` |
| Straighten / educate quotes | `stringdoctor.misc.straightenQuotes` |
| Switch file path separators | `stringdoctor.misc.switchPathSeparators` |
| Select all occurrences for all carets | `stringdoctor.misc.selectAllOccurrences` |
| Duplicate line or selection and replace | `stringdoctor.misc.duplicateAndReplace` |
| Extend selection (CamelHumps) | `stringdoctor.misc.extendSelectionCamelHumps` |

<!-- gen:migration:end -->

## Installing locally for testing

### 1. Run in an Extension Development Host (fastest)

The standard dev loop:

```bash
npm install
```

Then open this folder in VS Code and press `F5` (`Run Extension`). A second VS Code window — the *Extension Development Host* — opens with StringDoctor active. Try it: select some text in any file and press `Alt+M` (open menu) or `Alt+Shift+M` (repeat last action).

Edits to `src/` are rebuilt automatically by `webpack --watch`. Restart the host with `F5` in the main window, or press `Cmd/Ctrl+R` inside the dev window, to pick up changes.

### 2. Package a `.vsix` and install it in your regular VS Code

Use this when you want to test the extension exactly as end users will get it:

```bash
npm install
npx @vscode/vsce package
```

This writes `string-doctor-0.0.1.vsix` to the repository root. Install it either from the terminal:

```bash
code --install-extension string-doctor-0.0.1.vsix
```

or inside VS Code: open the Extensions view (`⇧⌘X`), click the `...` menu → *Install from VSIX…* and pick the file. Then run *Developer: Reload Window*.

Note: `vsce` requires a `publisher` field in `package.json`; add one (e.g. `"publisher": "faber-numeris"`) before packaging if it is missing.

### 3. Run the automated test suite

```bash
npm test
```

Compiles the sources and runs the Mocha suite in an isolated VS Code instance that is downloaded into `.vscode-test/` (git-ignored).

## Credits and license

StringDoctor is a clean-room re-implementation of the *behavior* of the JetBrains plugin
"String Manipulation" by Vojtěch Krása ([source](https://github.com/krasa/StringManipulation), Apache-2.0).
No source code was copied. Licensed under Apache-2.0, see [LICENSE](LICENSE) and [NOTICE](NOTICE).