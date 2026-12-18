// Bundles desktop (CJS shim + ESM lazy chunks) and web (browser CJS) targets and enforces size budgets.
// Example: pnpm build
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build, type Metafile } from 'esbuild';

const ROOT = process.cwd();
const DIST = join(ROOT, 'dist');
const BYTES_PER_KB = 1024;
const ENTRY_BUDGET_KB = 40;
const CORE_BUDGET_KB = 150;
const ENTRY_BUDGET_BYTES = ENTRY_BUDGET_KB * BYTES_PER_KB;
const CORE_BUDGET_BYTES = CORE_BUDGET_KB * BYTES_PER_KB;

const CJS_SHIM = [
  "'use strict';",
  "exports.activate = (context) => import('./node/extension.mjs').then((mod) => mod.activate(context));",
  'exports.deactivate = () => {};',
  '',
].join('\n');

async function buildDesktop(): Promise<Metafile> {
  const result = await build({
    entryPoints: [join(ROOT, 'src/extension.ts')],
    outdir: join(DIST, 'node'),
    outExtension: { '.js': '.mjs' },
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    external: ['vscode'],
    minify: true,
    sourcemap: true,
    metafile: true,
  });
  writeFileSync(join(DIST, 'extension.js'), CJS_SHIM);
  return result.metafile;
}

async function buildWeb(): Promise<Metafile> {
  const result = await build({
    entryPoints: [join(ROOT, 'src/extension.web.ts')],
    outfile: join(DIST, 'extension.web.js'),
    bundle: true,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    external: ['vscode'],
    minify: true,
    sourcemap: true,
    metafile: true,
  });
  return result.metafile;
}

function isJsOutput(path: string): boolean {
  return path.endsWith('.mjs') || path.endsWith('.js');
}

function isYamlChunk(output: Metafile['outputs'][string]): boolean {
  return Object.keys(output.inputs).some((input) => input.includes('node_modules/yaml') || input.includes('node_modules/.pnpm/yaml'));
}

function checkDesktopBudget(meta: Metafile): void {
  const entryMeta = meta.outputs['dist/node/extension.mjs'];
  if (entryMeta === undefined) throw new Error('Missing dist/node/extension.mjs in metafile');
  const shimBytes = readFileSync(join(DIST, 'extension.js')).byteLength;
  const entryBytes = entryMeta.bytes + shimBytes;
  if (entryBytes > ENTRY_BUDGET_BYTES) throw new Error(`Desktop entry ${String(entryBytes)} B > ${String(ENTRY_BUDGET_BYTES)} B`);
  const entryInputs = Object.keys(entryMeta.inputs);
  if (entryInputs.some((path) => path.includes('yaml') || path.includes('noble'))) {
    throw new Error('Desktop entry must not eagerly bundle yaml or @noble/hashes');
  }
  const coreBytes = Object.entries(meta.outputs)
    .filter(([path, output]) => isJsOutput(path) && !isYamlChunk(output))
    .reduce((sum, [, output]) => sum + output.bytes, 0) + shimBytes;
  if (coreBytes > CORE_BUDGET_BYTES) throw new Error(`Desktop core ${String(coreBytes)} B > ${String(CORE_BUDGET_BYTES)} B`);
  reportSizes({ label: 'Desktop', entryBytes, coreBytes, chunkCount: Object.keys(meta.outputs).filter(isJsOutput).length });
}

interface SizeReport {
  readonly label: string;
  readonly entryBytes: number;
  readonly coreBytes: number;
  readonly chunkCount: number;
}

function checkWebBudget(meta: Metafile): void {
  const webInputs = Object.keys(meta.inputs);
  const nodeBuiltin = webInputs.find((path) => path.startsWith('node:'));
  if (nodeBuiltin !== undefined) throw new Error(`Web bundle must not import ${nodeBuiltin}`);
  const webBytes = meta.outputs['dist/extension.web.js']?.bytes ?? 0;
  console.log(`Web bundle: ${(webBytes / BYTES_PER_KB).toFixed(1)} KB`);
}

function reportSizes(report: SizeReport): void {
  const entryKb = (report.entryBytes / BYTES_PER_KB).toFixed(1);
  const coreKb = (report.coreBytes / BYTES_PER_KB).toFixed(1);
  console.log(`${report.label}: entry ${entryKb} KB, core ${coreKb} KB (${String(report.chunkCount)} chunks)`);
}

async function main(): Promise<void> {
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });
  const [desktopMeta, webMeta] = await Promise.all([buildDesktop(), buildWeb()]);
  writeFileSync(join(DIST, 'meta-desktop.json'), JSON.stringify(desktopMeta, null, 2));
  writeFileSync(join(DIST, 'meta-web.json'), JSON.stringify(webMeta, null, 2));
  checkDesktopBudget(desktopMeta);
  checkWebBudget(webMeta);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
