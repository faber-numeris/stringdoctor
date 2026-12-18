# `core/services`

Platform-independent capability interfaces (`HashProvider`, `RandomSource`, `Services`) and a deterministic `mulberry32` PRNG (`seededRandom.ts`) for tests and seeded shuffles.

## Add a new service capability
1. Declare the interface on `Services` in `services.ts` (keep it free of `node:*` or `vscode`).
2. Implement desktop and web providers in `src/vscode/services/`.
3. Pass a deterministic stub in `test/helpers.ts` and verify parity in `test/vscode/services.test.ts`.
