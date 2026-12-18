import { describe, expect, it } from 'vitest';
import { tokenize } from '../../src/core/text/tokenizer';

const cases: [string, string[]][] = [
  ['fooBar', ['foo', 'Bar']],
  ['HTTPServer', ['HTTP', 'Server']],
  ['parseXML2Json', ['parse', 'XML', '2', 'Json']],
  ['my.some-property[0]', ['my', 'some', 'property', '0']],
  ['snake_case_word', ['snake', 'case', 'word']],
  ['Ünïcode Straße', ['Ünïcode', 'Straße']],
  ['ÀbÇd', ['Àb', 'Çd']],
  ['', []],
  ['___', []],
];

describe('tokenize', () => {
  it.each(cases)('splits %j into words', (input, expected) => {
    expect(tokenize(input).words).toEqual(expected);
  });

  it('preserves leading and trailing separators', () => {
    expect(tokenize('__foo_bar_')).toEqual({ leading: '__', words: ['foo', 'bar'], trailing: '_' });
  });
});
