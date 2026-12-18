import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    coverage: { include: ['src/core/**'], thresholds: { lines: 90, functions: 90, branches: 90 } },
  },
});
