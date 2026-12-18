import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { FILTER_COMMANDS } from '../../src/core/filter/commands';
import { FILTER_YAML_COMMANDS } from '../../src/core/filter/yamlCommands';
import { validatePattern } from '../../src/core/filter/pattern';
import { checkProperty, createRunner, makeContext } from '../helpers';

const run = (id: string, input: string[], args: Record<string, string> = {}) =>
  createRunner([...FILTER_COMMANDS, ...FILTER_YAML_COMMANDS], makeContext({}, args))(id, input);

describe('grep family', () => {
  const text = ['apple\nBanana\ncherry\napricot'];

  it('keeps lines containing plain text', () => {
    expect(run('filter.grep', text, { pattern: 'ap' })).toEqual(['apple\napricot']);
  });

  it('is case sensitive unless asked otherwise', () => {
    expect(run('filter.grep', text, { pattern: 'banana' })).toEqual(['']);
    expect(run('filter.grep', text, { pattern: 'banana', ignoreCase: 'true' })).toEqual(['Banana']);
  });

  it('supports /regex/flags', () => {
    expect(run('filter.grep', text, { pattern: '/^A/i' })).toEqual(['apple\napricot']);
    expect(run('filter.grep', text, { pattern: '/^a/g' })).toEqual(['apple\napricot']);
    expect(run('filter.grep', text, { pattern: '/BANANA/', ignoreCase: 'true' })).toEqual(['Banana']);
  });

  it('inverts and groups', () => {
    expect(run('filter.invertedGrep', text, { pattern: 'ap' })).toEqual(['Banana\ncherry']);
    expect(run('filter.groupByGrep', text, { pattern: 'ap' })).toEqual(['apple\napricot\n\nBanana\ncherry']);
    expect(run('filter.groupByGrep', ['a\nb'], { pattern: 'zzz' })).toEqual(['a\nb']);
  });

  it('reports an invalid regex once per target and exposes validation', () => {
    expect(run('filter.grep', ['x', 'y'], { pattern: '/(/' })).toEqual([expect.stringMatching(/^ERR:Invalid pattern/), expect.stringMatching(/^ERR:Invalid pattern/)]);
    expect(validatePattern('/(/')).toBeDefined();
    expect(validatePattern('/a+/')).toBeUndefined();
    expect(validatePattern('plain(')).toBeUndefined();
  });
});

describe('whitespace and line removal', () => {
  it.each([
    ['filter.trim', '  a  \n\tb ', 'a\nb'],
    ['filter.trimTrailing', '  a  \n b ', '  a\n b'],
    ['filter.trimLeading', '  a  \n b ', 'a  \nb '],
    ['filter.collapseWhitespace', 'a   b\t\tc\nd', 'a b c\nd'],
    ['filter.removeSpaces', ' a b\tc\nd ', 'abc\nd'],
    ['filter.removeNewlines', 'a\nb\nc', 'abc'],
    ['filter.removeEmptyLines', 'a\n\n  \nb', 'a\nb'],
    ['filter.removeConsecutiveEmptyLines', 'a\n\n\n\nb\n\nc', 'a\n\nb\n\nc'],
    ['filter.removeDuplicates', 'a\nb\na\nc\nb', 'a\nb\nc'],
    ['filter.keepOnlyDuplicates', 'a\nb\na\nc\nb\nd', 'a\nb\na\nb'],
  ])('%s turns %j into %j', (id, input, expected) => {
    expect(run(id, [input])).toEqual([expected]);
  });

  it('removes duplicates across several selections keeping the first', () => {
    expect(run('filter.removeDuplicates', ['a', 'b', 'a'])).toEqual(['a', 'b']);
  });

  it('flags missing key ranges for subselection dedupe', () => {
    expect(run('filter.removeDuplicatesBySubselection', ['a'])[0]).toMatch(/^ERR:/);
  });

  it('dedupes by subselection keys with empty output meaning delete', () => {
    const context = { ...makeContext(), keys: [{ start: 0, end: 1 }, { start: 0, end: 1 }, { start: 0, end: 1 }] };
    const command = FILTER_COMMANDS.find((candidate) => candidate.id === 'filter.removeDuplicatesBySubselection');
    const outcomes = command?.run(['a 1', 'b 2', 'a 3'], context).map((item) => (item.ok ? item.value : item.error));
    expect(outcomes).toEqual(['a 1', 'b 2', '']);
  });
});

describe('delimiters and JSON', () => {
  it('joins lines and splits them back', () => {
    expect(run('filter.joinByDelimiter', ['a\nb\nc\n'], { delimiter: ', ' })).toEqual(['a, b, c']);
    expect(run('filter.splitByDelimiter', ['a,b,c'], { delimiter: ',' })).toEqual(['a\nb\nc']);
    expect(run('filter.splitByDelimiter', ['a,b'], { delimiter: '' })).toEqual(['a,b']);
  });

  it('minifies JSON and reports errors with a position', () => {
    expect(run('filter.minifyJson', ['{\n "a": [1, 2]\n}'])).toEqual(['{"a":[1,2]}']);
    expect(run('filter.minifyJson', ['{"a":'])[0]).toMatch(/^ERR:.* at line 1/);
  });

  it('converts JSON to YAML and back', () => {
    const yaml = run('filter.jsonYaml', ['{"a":[1,2],"b":"x","c":12345678901234567890}'])[0] ?? '';
    expect(yaml).toBe('a:\n  - 1\n  - 2\nb: x\nc: 12345678901234567890\n');
    expect(run('filter.jsonYaml', [yaml])).toEqual(['{\n  "a": [\n    1,\n    2\n  ],\n  "b": "x",\n  "c": 12345678901234567890\n}']);
  });

  it('converts YAML scalars of every kind to JSON', () => {
    expect(run('filter.jsonYaml', ['a: null\nb: true\nc: 1.5\nd: "s"\ne: []']))
      .toEqual(['{\n  "a": null,\n  "b": true,\n  "c": 1.5,\n  "d": "s",\n  "e": []\n}']);
  });

  it('reports invalid YAML and JSON with line and column', () => {
    expect(run('filter.jsonYaml', ['a: [1, 2'])[0]).toMatch(/^ERR:.*line 1/);
    expect(run('filter.jsonYaml', ['{"a" 1}'])[0]).toMatch(/^ERR:.*line 1, column 6/);
    expect(run('filter.jsonYaml', ['a: b: c'])[0]).toMatch(/^ERR:/);
  });

  it('round trips JSON -> YAML -> JSON with semantic equality', () => {
    const safeKey = fc.stringMatching(/^[a-zA-Z_][a-zA-Z0-9_]{0,8}$/);
    const scalar = fc.oneof(
      fc.constant(null),
      fc.boolean(),
      fc.integer({ min: -100000, max: 100000 }),
      fc.stringMatching(/^[a-zA-Z0-9 _.,-]{0,16}$/),
    );
    const jsonObject = fc.dictionary(safeKey, fc.oneof(scalar, fc.array(scalar, { maxLength: 4 })), { minKeys: 1, maxKeys: 5 });
    checkProperty(fc.property(jsonObject, (value) => {
      const jsonText = JSON.stringify(value);
      const toYaml = run('filter.jsonYaml', [jsonText])[0] ?? '';
      expect(toYaml).not.toMatch(/^ERR:/);
      const backToJson = run('filter.jsonYaml', [toYaml])[0] ?? '';
      expect(backToJson).not.toMatch(/^ERR:/);
      expect(parse(backToJson)).toEqual(value);
    }));
  });
});
