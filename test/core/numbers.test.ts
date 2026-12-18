import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { addToNumber } from '../../src/core/numbers/arithmetic';
import { NUMBERS_COMMANDS } from '../../src/core/numbers/commands';
import type { Settings } from '../../src/core/settings';
import { checkProperty, createRunner, makeContext } from '../helpers';

interface RunOptions {
  readonly args?: Record<string, string>;
  readonly settings?: Partial<Settings>;
}

const run = (id: string, input: string[], options: RunOptions = {}) =>
  createRunner(NUMBERS_COMMANDS, makeContext(options.settings, options.args))(id, input);

const HUGE = 10n ** 30n;

describe('addToNumber', () => {
  it.each([
    ['9', 1, '10'], ['007', 3, '010'], ['099', 1, '100'], ['-1', 2, '1'], ['1', -2, '-1'],
    ['0', -1, '-1'], ['-1', 1, '0'], ['1.99', 1, '2.99'], ['0.5', -1, '-0.5'], ['-0.5', 1, '0.5'],
  ])('adds to %s with step %i giving %s', (literal, step, expected) => {
    expect(addToNumber(literal, BigInt(step))).toBe(expected);
  });

  it('is exact beyond 2^53', () => {
    expect(addToNumber('9007199254740993', BigInt(1))).toBe('9007199254740994');
  });

  it('rejects text that is not a number literal', () => {
    expect(addToNumber('abc', BigInt(1))).toBeUndefined();
  });

  it('stepping up then down restores the literal when no padding is lost', () => {
    checkProperty(fc.property(fc.bigInt(-HUGE, HUGE), fc.bigInt(-1000n, 1000n), (value, step) => {
      const up = addToNumber(value.toString(), step) ?? '';
      expect(addToNumber(up, -step)).toBe(value.toString());
    }));
  });
});

describe('number commands', () => {
  it('increments every number and keeps zero padding', () => {
    expect(run('numbers.increment', ['a9 b08 c-3'])).toEqual(['a10 b09 c-4']);
  });

  it('decrements and treats a glued hyphen as a separator, not a sign', () => {
    expect(run('numbers.decrement', ['item-5 -5'])).toEqual(['item-4 -6']);
  });

  it('uses the step setting', () => {
    expect(run('numbers.increment', ['1'], { settings: { incrementStep: 5 } })).toEqual(['6']);
  });

  it('asks for an amount with the "by" variants', () => {
    expect(run('numbers.incrementBy', ['10'], { args: { amount: '25' } })).toEqual(['35']);
    expect(run('numbers.decrementBy', ['10'], { args: { amount: '3' } })).toEqual(['7']);
  });

  it('rejects a non-integer amount', () => {
    expect(run('numbers.incrementBy', ['10'], { args: { amount: '1.5' } })[0]).toMatch(/^ERR:Step must be/);
  });

  it('handles decimals or splits them depending on the setting', () => {
    expect(run('numbers.increment', ['3.14'])).toEqual(['4.14']);
    expect(run('numbers.increment', ['3.14'], { settings: { incrementDecimals: false } })).toEqual(['4.15']);
  });

  it('reports text without numbers', () => {
    expect(run('numbers.increment', ['none'])).toEqual(['ERR:No numbers found']);
  });

  it('duplicates the line with incremented numbers', () => {
    expect(run('numbers.duplicateIncrement', ['id1'])).toEqual(['id1\nid2']);
    expect(run('numbers.duplicateDecrement', ['id1'])).toEqual(['id1\nid0']);
  });

  it('creates a sequence across selections from the first number', () => {
    expect(run('numbers.createSequence', ['row 5', 'row 1', 'row 1'])).toEqual(['row 5', 'row 6', 'row 7']);
    expect(run('numbers.createSequence', ['none', 'x1'])).toEqual(['ERR:No numbers found', 'ERR:No numbers found']);
  });

  it('flags selections without a number in a sequence', () => {
    expect(run('numbers.createSequence', ['1', 'x'])).toEqual(['1', 'ERR:No numbers found']);
  });

  it('makes duplicate numbers unique across selections', () => {
    expect(run('numbers.incrementDuplicates', ['1 1 2', '2 1'])).toEqual(['1 2 3', '4 5']);
  });
});
