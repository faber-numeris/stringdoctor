import { describe, expect, it } from 'vitest';
import { nextHumpEnd, previousHumpStart } from '../../src/core/misc/camelHumps';
import { MISC_COMMANDS } from '../../src/core/misc/commands';
import { createRunner, makeContext } from '../helpers';

const run = (id: string, input: string[], args: Record<string, string> = {}) =>
  createRunner(MISC_COMMANDS, makeContext({}, args))(id, input);

describe('misc commands', () => {
  it.each([
    ['misc.reverseLetters', 'a😀b👩‍👩‍👧', '👩‍👩‍👧b😀a'],
    ['misc.reverseLetters', 'e\u0301x', 'xe\u0301'],
    ['misc.swapWords', 'one two  three', 'three two  one'],
    ['misc.swapWords', 'single', 'single'],
    ['misc.swapCharacters', 'ab', 'ba'],
    ['misc.swapCharacters', 'abc', 'cba'],
    ['misc.swapCharacters', '', ''],
    ['misc.swapLines', 'a\nb', 'b\na'],
    ['misc.swapLines', 'a\nb\nc', 'c\nb\na'],
    ['misc.straightenQuotes', '«a» „b“ “c” ‘d’ ‚e’', '"a" "b" "c" \'d\' \'e\''],
    ['misc.educateQuotes', `"hi" it's 'x'`, '“hi” it’s ‘x’'],
    ['misc.switchPathSeparators', 'C:\\dir\\file', 'C:/dir/file'],
    ['misc.switchPathSeparators', '/usr/bin', '\\usr\\bin'],
  ])('%s turns %j into %j', (id, input, expected) => {
    expect(run(id, [input])).toEqual([expected]);
  });

  it('swaps tokens keeping spacing', () => {
    expect(run('misc.swapTokens', ['a, b, c'], { delimiter: ',' })).toEqual(['c, b, a']);
    expect(run('misc.swapTokens', ['a b'], { delimiter: '' })).toEqual(['a b']);
  });

  it('rotates selections so two selections swap', () => {
    expect(run('misc.swapSelections', ['a', 'b'])).toEqual(['b', 'a']);
    expect(run('misc.swapSelections', ['a', 'b', 'c'])).toEqual(['c', 'a', 'b']);
    expect(run('misc.swapSelections', [])).toEqual([]);
  });

  it('duplicates and replaces in the copy', () => {
    expect(run('misc.duplicateAndReplace', ['id: foo'], { find: 'foo', replace: 'bar' })).toEqual(['id: foo\nid: bar']);
    expect(run('misc.duplicateAndReplace', ['x'], {})).toEqual(['x\nx']);
  });

  it('wraps text with prefix and suffix', () => {
    expect(run('misc.wrap', ['a, b'], { prefix: '(', suffix: ')' })).toEqual(['(a, b)']);
    expect(run('misc.wrap', ['a'], {})).toEqual(['a']);
  });
});

describe('quotes', () => {
  it.each([
    ['"a"', "'a'"],
    ["'a'", '`a`'],
    ['`a`', '"a"'],
    [`"it's"`, `'it\\'s'`],
    [`'say "hi"'`, '`say "hi"`'],
    [`"a\\"b"`, `'a"b'`],
    ['"a\\\\b"', "'a\\\\b'"],
  ])('cycles %s to %s', (input, expected) => {
    expect(run('misc.cycleQuotes', [input])).toEqual([expected]);
  });

  it('swaps strictly between double and single', () => {
    expect(run('misc.swapQuotes', [`"it's"`])).toEqual([`'it\\'s'`]);
    expect(run('misc.swapQuotes', [`'a\\'b'`])).toEqual([`"a'b"`]);
    expect(run('misc.swapQuotes', ['`a`'])[0]).toMatch(/^ERR:/);
  });

  it('reports unquoted text', () => {
    expect(run('misc.cycleQuotes', ['abc'])).toEqual(['ERR:Not a quoted string']);
    expect(run('misc.cycleQuotes', ['"'])).toEqual(['ERR:Not a quoted string']);
  });
});

describe('camel humps', () => {
  it('finds the next and previous hump boundaries', () => {
    expect(nextHumpEnd('fooBarBaz', 0)).toBe(3);
    expect(nextHumpEnd('fooBarBaz', 3)).toBe(6);
    expect(nextHumpEnd('fooBarBaz', 9)).toBeUndefined();
    expect(previousHumpStart('fooBarBaz', 9)).toBe(6);
    expect(previousHumpStart('fooBar', 0)).toBeUndefined();
  });
});
