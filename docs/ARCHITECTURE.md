# Architecture

StringDoctor follows **functional core, imperative shell** with strict one-way dependencies enforced by `dependency-cruiser` (`pnpm deps`).

```mermaid
flowchart LR
  Desktop["src/extension.ts (Node)"] --> Activate["src/vscode/activate.ts"]
  Web["src/extension.web.ts (Browser)"] --> Activate
  Activate --> Registry["src/vscode/commandRegistry.ts"]
  Activate --> Hover["src/vscode/hover.ts & codeActions.ts"]
  Activate --> Preview["src/vscode/preview.ts"]
  Registry --> Index["src/generated/commandIndex.ts"]
  Registry --> Runner["src/vscode/runCoreCommand.ts"]
  Registry --> Phase2["src/vscode/phase2Dispatch.ts"]
  Phase2 -. lazy import .-> P2Adapters["recipesAdapter / renameAndReplace / cursorActions"]
  Runner -. lazy import .-> CoreReg["src/core/registry.ts"]
  Registry -. lazy import .-> ExtrasReg["src/core/extras/registry.ts"]
  Hover -. lazy import .-> Detectors["src/core/detectors/*"]
  CoreReg -. lazy chunk .-> Modules["src/core/{case,escape,encode,numbers,sort,align,filter,misc}"]
  ExtrasReg -. lazy chunk .-> Extras["src/core/extras/{convert,generate,list,util}"]
  P2Adapters --> Recipes["src/core/recipes/* & src/core/cursor/*"]
  Modules --> Text["src/core/text/* & src/core/result.ts"]
  Extras --> Result["src/core/result.ts"]
```

## Key Invariants

- **Pure core**: `src/core/**` has zero `vscode` and zero `node:*` imports. Core functions return `Result<T, E>` instead of throwing on user input.
- **Lazy loading**: At activation, VS Code loads only `commandIndex.ts` metadata (`< 20 KB` entry bundle). Each command group, prompt UI, Quick Pick menu, recipes, detectors, `src/core/extras/`, `yaml`, `smol-toml`, `nodeHash`, and `@noble/hashes` loads on first use.
- **Separable extras**: `src/core/extras/` is isolated behind `core-no-extras` in `.dependency-cruiser.cjs` (Phase 1/2 core modules cannot import it) so extras can be split into a companion extension later without rewrites.
- **Single source of truth**: Commands and settings are declared once in `src/core/*/commands.ts`, `src/vscode/catalog.ts`, and `src/vscode/settingsSchema.ts`. Running `pnpm gen` updates `package.json`, `package.nls.json`, `src/generated/commandIndex.ts`, and `README.md`.
- **Atomic edits**: Each command runs inside a single `editor.edit()` call (one undo step), converts `\n` to the document's EOL, shrinks replacements to minimal diffs, and maps selections forward.

## How to Add a Command

1. **Implement the pure transform** under `src/core/<group>/` (target `<= 15` lines per function, return `Result<string>` if it can fail).
2. **Declare the `Command` entry** in `src/core/<group>/commands.ts` (`id`, `title`, `group`, `scope`, optional `inputs`, `run`).
3. **Add unit tests** in `test/core/<group>.test.ts` (including edge cases and property tests where applicable).
4. **Regenerate & verify**:
   ```bash
   pnpm gen
   pnpm lint && pnpm typecheck && pnpm deps && pnpm knip && pnpm test && pnpm build
   ```
