# `src/core/extras`

Phase 3 optional developer productivity tools (converters, generators, list conversions, and utilities).

## Design boundary
- Pure TypeScript with zero `vscode` or `node:*` imports.
- Loaded lazily through `registry.ts` so extension startup and Phase 1/2 bundles stay lightweight.
- Enforced by `.dependency-cruiser.cjs` (`core-no-extras`): core modules under `src/core/` outside `src/core/extras/` cannot import from here, so this folder can be extracted into a separate extension cleanly.
