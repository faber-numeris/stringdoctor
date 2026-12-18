import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { SORT_COMMANDS } from '../../src/core/sort/commands';
import { createComparator } from '../../src/core/sort/comparators';
import { sortPlain } from '../../src/core/sort/lineSorts';
import { sortBy } from '../../src/core/sort/sortBy';
import { sortHierarchically } from '../../src/core/sort/hierarchical';
import type { Settings } from '../../src/core/settings';
import { checkProperty, createRunner, makeContext } from '../helpers';

interface Options {
  readonly args?: Record<string, string>;
  readonly settings?: Partial<Settings>;
}
const run = (id: string, input: string[], options: Options = {}) =>
  createRunner(SORT_COMMANDS, makeContext(options.settings, options.args))(id, input);

describe('line sorts', () => {
  it('sorts naturally so file2 comes before file10', () => {
    expect(run('sort.caseSensitiveAsc', ['file10\nfile2\nfile1'])).toEqual(['file1\nfile2\nfile10']);
  });

  it('uses binary order when configured', () => {
    expect(run('sort.caseSensitiveAsc', ['b\nB\na'], { settings: { sortMode: 'binary' } })).toEqual(['B\na\nb']);
  });

  it('collator mode honors the numeric setting', () => {
    const lines = ['file10\nfile2'];
    expect(run('sort.caseSensitiveAsc', lines, { settings: { sortMode: 'collator', sortNumeric: false } })).toEqual(['file10\nfile2']);
    expect(run('sort.caseSensitiveAsc', lines, { settings: { sortMode: 'collator', sortNumeric: true } })).toEqual(['file2\nfile10']);
  });

  it('falls back to the default locale for an invalid locale tag', () => {
    expect(run('sort.caseSensitiveAsc', ['b\na'], { settings: { sortLocale: 'not a locale!' } })).toEqual(['a\nb']);
  });

  it('sorts descending and case-insensitively', () => {
    expect(run('sort.caseSensitiveDesc', ['a\nc\nb'])).toEqual(['c\nb\na']);
    expect(run('sort.caseInsensitiveAsc', ['b\nA\nB\na'])).toEqual(['A\na\nb\nB']);
    expect(run('sort.caseInsensitiveDesc', ['a\nC\nb'])).toEqual(['C\nb\na']);
  });

  it('keeps a trailing newline in place', () => {
    expect(run('sort.caseSensitiveAsc', ['b\na\n'])).toEqual(['a\nb\n']);
  });

  it('sorts several selections as items', () => {
    expect(run('sort.caseSensitiveAsc', ['c', 'a', 'b'])).toEqual(['a', 'b', 'c']);
  });

  it('sorts by length counting code points and keeps ties stable', () => {
    expect(run('sort.lengthAsc', ['bbb\n😀😀\naa\nc'])).toEqual(['c\n😀😀\naa\nbbb']);
    expect(run('sort.lengthDesc', ['c\naa\nbbb\ndd'])).toEqual(['bbb\naa\ndd\nc']);
  });

  it('sorts hexadecimally with non-hex lines last', () => {
    expect(run('sort.hexadecimal', ['0xFF\nzz\n0a\n1f\nffffffffffffffffff'])).toEqual(['0a\n1f\n0xFF\nffffffffffffffffff\nzz']);
  });

  it('reverses lines', () => {
    expect(run('sort.reverseLines', ['a\nb\nc'])).toEqual(['c\nb\na']);
  });

  it('shuffles reproducibly with a seed and keeps every line', () => {
    const first = run('sort.shuffleLines', ['1\n2\n3\n4\n5\n6'], { args: { seed: '7' } });
    expect(first).toEqual(run('sort.shuffleLines', ['1\n2\n3\n4\n5\n6'], { args: { seed: '7' } }));
    expect(first[0]?.split('\n').sort()).toEqual(['1', '2', '3', '4', '5', '6']);
  });

  it('shuffles characters without splitting graphemes', () => {
    const result = run('sort.shuffleCharacters', ['a👩‍👩‍👧b'], { args: { seed: '3' } })[0] ?? '';
    expect(Array.from(result.replace('👩‍👩‍👧', 'F')).sort()).toEqual(['F', 'a', 'b']);
  });
});

describe('structured sorts', () => {
  it('sorts by subselection moving whole lines', () => {
    const context = { ...makeContext(), keys: [{ start: 2, end: 3 }, { start: 2, end: 3 }, { start: 2, end: 3 }] };
    const outcome = SORT_COMMANDS.find((command) => command.id === 'sort.bySubselection')?.run(['x c', 'y a', 'z b'], context);
    expect(outcome?.map((item) => (item.ok ? item.value : item.error))).toEqual(['y a', 'z b', 'x c']);
  });

  it('asks for a selection when no key ranges exist', () => {
    expect(run('sort.bySubselection', ['a'])[0]).toMatch(/^ERR:/);
  });

  it('sorts tokens keeping the spacing slots', () => {
    expect(run('sort.tokens', ['c, a,b'], { args: { delimiter: ',' } })).toEqual(['a, b,c']);
    expect(run('sort.tokens', ['b a'], { args: { delimiter: '' } })).toEqual(['b a']);
  });

  it('sorts a hierarchy with children traveling with their parent', () => {
    const tree = 'b\n  y\n  x\n    q\n    p\na\n\n  z';
    expect(run('sort.hierarchical', [tree])).toEqual(['a\n\n  z\nb\n  x\n    p\n    q\n  y']);
  });

  it('sorts JSON keys recursively while keeping arrays, indentation and big numbers', () => {
    const input = '{\n\t"b": [{"z":1,"y":2}],\n\t"a": 12345678901234567890\n}';
    expect(run('sort.json', [input])).toEqual(['{\n\t"a": 12345678901234567890,\n\t"b": [\n\t\t{\n\t\t\t"y": 2,\n\t\t\t"z": 1\n\t\t}\n\t]\n}']);
    expect(run('sort.json', ['{"b":1,"a":2}'])).toEqual(['{"a":2,"b":1}']);
    expect(run('sort.json', ['{"a"'])[0]).toMatch(/^ERR:/);
  });

  it('exposes the hierarchical sorter directly', () => {
    expect(sortHierarchically(['b', 'a'], createComparator({ sortMode: 'binary', sortLocale: '', sortNumeric: true }))).toEqual(['a', 'b']);
  });
});

describe('sort properties', () => {
  it('returns a permutation of the input and is stable', () => {
    checkProperty(fc.property(fc.array(fc.string({ maxLength: 5 })), (items) => {
      const tagged = items.map((value, index) => ({ value, index }));
      const sorted = sortBy(tagged, (entry) => entry.value.length, (left, right) => left - right);
      expect([...sorted].map((entry) => entry.index).sort((a, b) => a - b)).toEqual(tagged.map((entry) => entry.index));
      for (let position = 1; position < sorted.length; position += 1) {
        const previous = sorted[position - 1];
        const current = sorted[position];
        if (previous && current && previous.value.length === current.value.length) {
          expect(previous.index).toBeLessThan(current.index);
        }
      }
    }));
  });

  it('falls back to Intl.Collator for non-ASCII, unmapped symbols and huge digit runs', () => {
    expect(run('sort.caseSensitiveAsc', ['café\ncafe\na'])).toEqual(['a\ncafe\ncafé']);
    expect(run('sort.caseInsensitiveAsc', ['É\ne'])).toEqual(['e\nÉ']);
    expect(run('sort.caseInsensitiveDesc', ['É\ne'])).toEqual(['É\ne']);
    expect(run('sort.caseSensitiveAsc', ['a@10\na@2'])).toEqual(['a@2\na@10']);
    const huge = '1'.repeat(10_005);
    expect(run('sort.caseSensitiveAsc', [`${huge}\n2`])).toEqual([`2\n${huge}`]);
    expect(run('sort.caseSensitiveDesc', ['file2\nfile10\nfile2'])).toEqual(['file10\nfile2\nfile2']);
    expect(run('sort.caseSensitiveAsc', ['00\n0\n007\n7\n2'])).toEqual(['00\n0\n2\n007\n7']);
  });

  it('fast ASCII natural sort agrees with Intl.Collator order', () => {
    const tokenArb = fc.stringMatching(/^[a-zA-Z0-9_.\-/ ]{0,12}$/);
    const collator = new Intl.Collator(undefined, { numeric: true });
    const natural = createComparator({ sortMode: 'natural', sortLocale: '', sortNumeric: true });
    checkProperty(fc.property(fc.array(tokenArb, { maxLength: 20 }), (lines) => {
      const actual = sortPlain(lines, natural);
      expect(actual).toHaveLength(lines.length);
      for (let i = 1; i < actual.length; i += 1) {
        expect(collator.compare(actual[i - 1] ?? '', actual[i] ?? '')).toBeLessThanOrEqual(0);
      }
    }));
  });
});
