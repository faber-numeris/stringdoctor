// `pnpm gen` writes generated files; `pnpm gen --check` fails when any of them is stale (used by CI).
// Example: pnpm gen && git diff --exit-code
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { collectCommands } from './gen/collect';
import { renderCommandIndex } from './gen/commandIndex';
import { buildContributes, buildNls } from './gen/contributes';
import { renderCommandTable, renderMigrationTable, renderSettingsTable } from './gen/readme';

const ROOT = process.cwd(); // pnpm scripts always run from the repository root
const JSON_INDENT = 2;

function read(path: string): string {
  return readFileSync(join(ROOT, path), 'utf8');
}

function replaceSection(document: string, name: string, content: string): string {
  const pattern = new RegExp(`(<!-- gen:${name}:start -->\\n)[\\s\\S]*?(<!-- gen:${name}:end -->)`, 'u');
  if (!pattern.test(document)) throw new Error(`README is missing the gen:${name} markers`);
  return document.replace(pattern, (_whole, start: string, end: string) => `${start}${content}\n${end}`);
}

function renderPackageJson(contributes: Record<string, unknown>): string {
  const manifest = JSON.parse(read('package.json')) as Record<string, unknown>;
  return `${JSON.stringify({ ...manifest, contributes }, null, JSON_INDENT)}\n`;
}

function renderReadme(commandTable: string): string {
  const withCommands = replaceSection(read('README.md'), 'commands', commandTable);
  const withSettings = replaceSection(withCommands, 'settings', renderSettingsTable());
  return replaceSection(withSettings, 'migration', renderMigrationTable());
}

async function main(): Promise<void> {
  const commands = await collectCommands();
  const outputs: Record<string, string> = {
    'package.json': renderPackageJson(buildContributes(commands)),
    'package.nls.json': `${JSON.stringify(buildNls(commands), null, JSON_INDENT)}\n`,
    'src/generated/commandIndex.ts': renderCommandIndex(commands),
    'README.md': renderReadme(renderCommandTable(commands)),
  };
  const isCheck = process.argv.includes('--check');
  const stale = Object.entries(outputs).filter(([path, content]) => !existsSync(join(ROOT, path)) || read(path) !== content).map(([path]) => path);
  if (isCheck) {
    if (stale.length > 0) throw new Error(`Generated files are stale: ${stale.join(', ')}. Run \`pnpm gen\`.`);
    return;
  }
  for (const [path, content] of Object.entries(outputs)) writeFileSync(join(ROOT, path), content);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
