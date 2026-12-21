# `core/recipes`

Pure pipeline engine (`validateRecipe`, `runRecipe`) and built-in recipe definitions (`BUILTIN_RECIPES`).

## Add a built-in recipe
1. Append a `Recipe` entry (`id`, `title`, `steps`) in `builtins.ts` referencing existing command ids and explicit `args`.
2. Verify all step ids and required args pass `validateRecipe`.
3. Add a test case in `test/core/recipes.test.ts`.
