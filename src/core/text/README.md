# `core/text`

Shared text primitives: word/acronym tokenizer, East-Asian display width, line splitting, selection target resolution, minimal diff calculation, position mapping, and atomic edit planning.

## Add a new text primitive
1. Keep functions pure, immutable, and free of `vscode` imports in a focused module (<= 150 lines target).
2. Return `Result` or `undefined` on missing matches rather than throwing.
3. Add table-driven tests in `test/core/tokenizer.test.ts` or `test/core/selectionModel.test.ts`.
