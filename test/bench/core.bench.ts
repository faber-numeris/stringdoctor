import { describe, test } from 'vitest';
import { convertCase } from '../../src/core/case/switchCase';
import { detectValues } from '../../src/core/detectors/registry';
import { removeDuplicates } from '../../src/core/filter/lineFilters';
import { createComparator } from '../../src/core/sort/comparators';
import { sortPlain } from '../../src/core/sort/lineSorts';

const ONE_MILLION = 1_000_000;
const HUNDRED_THOUSAND = 100_000;
const lines = Array.from({ length: ONE_MILLION }, (_, index) => `item_${String((ONE_MILLION - index) % 500_000)}_row`);
const wordsText = Array.from({ length: HUNDRED_THOUSAND }, (_, index) => `someLongIdentifierName${String(index)}`).join(' ');
const binaryCompare = createComparator({ sortMode: 'binary', sortLocale: '', sortNumeric: false });
const naturalCompare = createComparator({ sortMode: 'natural', sortLocale: '', sortNumeric: true });
const hoverToken4K = `${'a'.repeat(4000)} #ff8000 1700000000`;

describe('core performance benchmarks', () => {
  test('sort 1M lines (binary)', async ({ bench }) => {
    await bench('sort 1M lines binary', () => {
      sortPlain(lines, binaryCompare);
    }).run({ iterations: 3, time: 100 });
  });

  test('sort 1M lines (natural)', async ({ bench }) => {
    await bench('sort 1M lines natural', () => {
      sortPlain(lines, naturalCompare);
    }).run({ iterations: 3, time: 100 });
  });

  test('dedupe 1M lines', async ({ bench }) => {
    await bench('dedupe 1M lines', () => {
      removeDuplicates(lines);
    }).run({ iterations: 3, time: 100 });
  });

  test('case convert 100k words', async ({ bench }) => {
    await bench('case convert 100k words', () => {
      convertCase(wordsText, 'snake_case', { acronyms: 'preserve' });
    }).run({ iterations: 3, time: 100 });
  });

  test('hover detect 4 KB token', async ({ bench }) => {
    await bench('hover detect 4 KB token', () => {
      detectValues(hoverToken4K, { nowMs: Date.now() });
    }).run({ iterations: 5, time: 100 });
  });
});
