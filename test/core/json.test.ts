import { describe, expect, it } from 'vitest';
import { parseJson } from '../../src/core/json/ast';
import { printJson } from '../../src/core/json/print';

const roundTrip = (text: string, indent: string): string => {
  const parsed = parseJson(text);
  return parsed.ok ? printJson(parsed.value, indent) : `ERR:${parsed.error}`;
};

describe('lossless JSON', () => {
  it('keeps huge numbers and string escapes exactly', () => {
    expect(roundTrip('{"a":12345678901234567890,"b":"\\u00e9\\n"}', '')).toBe('{"a":12345678901234567890,"b":"\\u00e9\\n"}');
  });

  it('minifies whitespace', () => {
    expect(roundTrip(' { "a" : [ 1 , true , null ] } ', '')).toBe('{"a":[1,true,null]}');
  });

  it('pretty prints with the requested indent and keeps empty containers short', () => {
    expect(roundTrip('{"a":[],"b":{},"c":[1,{"d":2}]}', '  ')).toBe(
      '{\n  "a": [],\n  "b": {},\n  "c": [\n    1,\n    {\n      "d": 2\n    }\n  ]\n}',
    );
  });

  it('keeps duplicate keys', () => {
    expect(roundTrip('{"a":1,"a":2}', '')).toBe('{"a":1,"a":2}');
  });

  it.each([
    ['{"a":}', 'Unexpected token at line 1, column 6'],
    ['{"a" 1}', "Expected ':' at line 1, column 6"],
    ['[1 2]', "Expected ',' or ']' at line 1, column 4"],
    ['{1:2}', 'Expected a string key at line 1, column 2'],
    ['[1]\nx', 'Unexpected trailing content at line 2, column 1'],
    ['', 'Unexpected token at line 1, column 1'],
    ['"a\nb"', 'Unexpected token at line 1, column 1'],
  ])('reports %j precisely', (text, message) => {
    expect(roundTrip(text, '')).toBe(`ERR:${message}`);
  });

  it('refuses absurd nesting instead of overflowing the stack', () => {
    expect(roundTrip('['.repeat(600) + ']'.repeat(600), '')).toMatch(/^ERR:Nesting too deep/);
  });
});
