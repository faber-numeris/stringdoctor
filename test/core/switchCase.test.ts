import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CASE_FORMATS, DEFAULT_CASE_CYCLE } from '../../src/core/case/formats';
import { convertCase, nextInCycle, toggleCase } from '../../src/core/case/switchCase';
import { tokenize } from '../../src/core/text/tokenizer';
import { checkProperty } from '../helpers';

const normalize = { acronyms: 'normalize' } as const;
const preserve = { acronyms: 'preserve' } as const;
const defaultCycle = DEFAULT_CASE_CYCLE;

const conversions: [string, string, string][] = [
  ['fooBar', 'snake_case', 'foo_bar'],
  ['foo_bar', 'camelCase', 'fooBar'],
  ['foo-bar', 'PascalCase', 'FooBar'],
  ['fooBar', 'SCREAMING_SNAKE_CASE', 'FOO_BAR'],
  ['fooBar', 'KEBAB-UPPERCASE', 'FOO-BAR'],
  ['fooBar', 'Words Capitalized', 'Foo Bar'],
  ['fooBar', 'First word capitalized', 'Foo bar'],
  ['fooBar', 'Capitalized_Snake_Case', 'Foo_Bar'],
  ['my.some-property[0]', 'Spring Boot System Env Variable', 'MY_SOME_PROPERTY_0'],
  ['_privateField', 'kebab-case', '_private-field'],
  ['straßeNähe', 'snake_case', 'straße_nähe'],
];

describe('convertCase', () => {
  it.each(conversions)('converts %j to %s as %j', (input, format, expected) => {
    expect(convertCase(input, format, normalize)).toEqual({ ok: true, value: expected });
  });

  it('keeps acronyms in camelCase when acronyms=preserve', () => {
    expect(convertCase('parse_XML_json', 'camelCase', preserve)).toEqual({ ok: true, value: 'parseXMLJson' });
  });

  it('normalizes acronyms when acronyms=normalize', () => {
    expect(convertCase('HTTPServer', 'camelCase', normalize)).toEqual({ ok: true, value: 'httpServer' });
  });

  it('reports an unknown format instead of throwing', () => {
    expect(convertCase('x', 'nope', normalize).ok).toBe(false);
  });

  it('returns separator-only text unchanged', () => {
    expect(convertCase('---', 'camelCase', normalize)).toEqual({ ok: true, value: '---' });
  });
});

describe('nextInCycle', () => {
  it('moves camelCase to kebab-case', () => {
    expect(nextInCycle('fooBar', defaultCycle, normalize)).toEqual({ ok: true, value: 'foo-bar' });
  });

  it('wraps around from the last format to the first', () => {
    expect(nextInCycle('FooBar', defaultCycle, normalize)).toEqual({ ok: true, value: 'fooBar' });
  });

  it('fails on an empty cycle', () => {
    expect(nextInCycle('x', [], normalize).ok).toBe(false);
  });
});

describe('toggleCase', () => {
  const pair = ['snake_case', 'camelCase'] as const;

  it('goes to the second format when the first matches', () => {
    expect(toggleCase('foo_bar', pair, normalize)).toEqual({ ok: true, value: 'fooBar' });
  });

  it('goes back to the first format when the second matches', () => {
    expect(toggleCase('fooBar', pair, normalize)).toEqual({ ok: true, value: 'foo_bar' });
  });

  it('goes to the first format when neither matches', () => {
    expect(toggleCase('Foo-Bar', pair, normalize)).toEqual({ ok: true, value: 'foo_bar' });
  });
});

describe('case properties', () => {
  const wordArb = fc.stringMatching(/^[a-z]{2,6}$/);
  const wordsArb = fc.array(wordArb, { minLength: 1, maxLength: 5 });

  it('round trips normalized lowercase word lists through every format', () => {
    checkProperty(fc.property(wordsArb, fc.constantFrom(...CASE_FORMATS), (words, format) => {
      const joined = words.join('_');
      const converted = convertCase(joined, format.id, normalize);
      expect(converted.ok).toBe(true);
      if (!converted.ok) return;
      const back = convertCase(converted.value, 'snake_case', normalize);
      expect(back).toEqual({ ok: true, value: joined });
      expect(tokenize(converted.value).words.map((word) => word.toLowerCase())).toEqual(words);
    }));
  });
});
