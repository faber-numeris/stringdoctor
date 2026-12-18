import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    exclude: ['test/integration/**'],
    coverage: { include: ['src/core/**/*.ts'], thresholds: { lines: 90, functions: 90, branches: 90 } },
  },
});
