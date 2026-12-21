# `core/json`

Lossless JSON AST parser and printer that preserves raw number literals, string escapes, and duplicate keys, with line/column errors.

## Extend the JSON AST or printer
1. Update the `JsonValue` union in `ast.ts` and handle all cases exhaustively in `print.ts`.
2. Keep `parseJson` non-throwing (`Result<JsonValue>`) with depth limits.
3. Add tests in `test/core/json.test.ts`.
