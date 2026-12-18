/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  packageManager: 'pnpm',
  testRunner: 'vitest',
  mutate: ['src/core/**/*.ts', '!src/core/**/commands.ts'],
  reporters: ['progress', 'clear-text', 'html'],
  coverageAnalysis: 'perTest',
  thresholds: { high: 80, low: 60, break: null },
};
