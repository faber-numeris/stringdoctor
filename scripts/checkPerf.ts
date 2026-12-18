// Performance gate: asserts 1M-line sorts complete under 2 s and hover detectors stay fast on 4 KB tokens.
// Example: pnpm perf
import { convertCase } from '../src/core/case/switchCase';
import { detectValues } from '../src/core/detectors/registry';
import { removeDuplicates } from '../src/core/filter/lineFilters';
import { createComparator } from '../src/core/sort/comparators';
import { sortPlain } from '../src/core/sort/lineSorts';

const ONE_MILLION = 1_000_000;
const HUNDRED_THOUSAND = 100_000;
const SCRAMBLE_PRIME = 2_654_435_761;
const MAX_SORT_MS = 2000;
const HOVER_ITERATIONS = 100;
const HOVER_MAX_MS = 50;
const TOKEN_PAD = 4000;

function measure(label: string, action: () => void): number {
  const start = performance.now();
  action();
  const elapsed = performance.now() - start;
  console.log(`${label}: ${elapsed.toFixed(1)} ms`);
  return elapsed;
}

function runHoverBenchmark(): void {
  const hoverMs = measure('Hover detectors (100x 4 KB)', () => {
    for (let i = 0; i < HOVER_ITERATIONS; i += 1) {
      detectValues(`${'x'.repeat(TOKEN_PAD)} #ff8000 1700000000 ${String(i)}`, { nowMs: 1_700_000_000_000 });
    }
  });
  if (hoverMs > HOVER_MAX_MS) {
    throw new Error(`Hover detector 4 KB benchmark exceeded ${String(HOVER_MAX_MS)} ms (${hoverMs.toFixed(1)} ms)`);
  }
}

function runSortBenchmarks(lines: readonly string[]): void {
  const binary = createComparator({ sortMode: 'binary', sortLocale: '', sortNumeric: false });
  const natural = createComparator({ sortMode: 'natural', sortLocale: '', sortNumeric: true });
  const binaryMs = measure('Sort 1M lines (binary)', () => {
    sortPlain(lines, binary);
  });
  const naturalMs = measure('Sort 1M lines (natural)', () => {
    sortPlain(lines, natural);
  });
  if (binaryMs > MAX_SORT_MS || naturalMs > MAX_SORT_MS) {
    throw new Error(`1M-line sort exceeded ${String(MAX_SORT_MS)} ms budget (binary=${binaryMs.toFixed(1)}, natural=${naturalMs.toFixed(1)})`);
  }
}

function main(): void {
  const lines = Array.from(
    { length: ONE_MILLION },
    (_, index) => `item_${String(((index * SCRAMBLE_PRIME) >>> 0) % ONE_MILLION)}_row`,
  );
  const words = Array.from({ length: HUNDRED_THOUSAND }, (_, index) => `someLongIdentifierName${String(index)}`).join(' ');
  runSortBenchmarks(lines);
  measure('Dedupe 1M lines', () => {
    removeDuplicates(lines);
  });
  measure('Case convert 100k words', () => {
    convertCase(words, 'snake_case', { acronyms: 'preserve' });
  });
  runHoverBenchmark();
}

main();
