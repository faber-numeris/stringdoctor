// Compiles VS Code desktop/web integration test files into dist/test/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';

const ROOT = process.cwd();
const OUT_DIR = join(ROOT, 'dist', 'test');

async function main(): Promise<void> {
  mkdirSync(OUT_DIR, { recursive: true });
  await build({
    entryPoints: [
      join(ROOT, 'test/integration/runTest.ts'),
      join(ROOT, 'test/integration/suite/index.ts'),
      join(ROOT, 'test/integration/suite/extension.test.ts'),
    ],
    outdir: OUT_DIR,
    outbase: join(ROOT, 'test/integration'),
    bundle: true,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    external: ['vscode', 'mocha', '@vscode/test-electron'],
    sourcemap: true,
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
