import { describe, expect, it } from 'vitest';
import { distributeLines, findRegexSpans, formatSequenceNumber, generateNumberSequence } from '../../src/core/cursor/helpers';

describe('cursor helpers', () => {
  it('distributes clipboard lines across cursors and cycles when fewer lines than cursors', () => {
    expect(distributeLines('one\r\ntwo\r\n', 5)).toEqual(['one', 'two', 'one', 'two', 'one']);
    expect(distributeLines('a', 0)).toEqual([]);
  });

  it('finds regex match spans and guards against empty matches and invalid regexes', () => {
    expect(findRegexSpans('a1 b22 c3', '/\\d+/')).toEqual({
      ok: true,
      value: [{ start: 1, end: 2 }, { start: 4, end: 6 }, { start: 8, end: 9 }],
    });
    expect(findRegexSpans('ab', '/a*/')).toEqual({ ok: true, value: [{ start: 0, end: 1 }] });
    expect(findRegexSpans('abc', '').ok).toBe(false);
    expect(findRegexSpans('abc', '/(/').ok).toBe(false);
  });

  it('formats and generates padded line number sequences', () => {
    expect(formatSequenceNumber(7, '{n:03}')).toBe('007');
    expect(formatSequenceNumber(-5, '{n:03}')).toBe('-005');
    expect(formatSequenceNumber(4, '')).toBe('4');
    expect(generateNumberSequence(3, { start: 10, step: 5, format: 'row_{n:04}' })).toEqual([
      'row_0010',
      'row_0015',
      'row_0020',
    ]);
  });
});
