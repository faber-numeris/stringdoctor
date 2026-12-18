import { describe, expect, it } from 'vitest';
import { err, ok } from '../../src/core/result';
import { describeSummary } from '../../src/core/text/editPlan';
import { mapPosition } from '../../src/core/text/mapPositions';
import { minimalEdit } from '../../src/core/text/minimalEdit';
import { advance, position } from '../../src/core/text/positions';
import { resolveTargets } from '../../src/core/text/targets';
import { quotedSpans, wordSpanAt } from '../../src/core/text/textRange';
import { sel, simulate, sourceOf, textBetween } from '../selectionHarness';

const upper = (texts: readonly string[]) => texts.map((text) => ok(text.toUpperCase()));
const word = { scope: 'selection', emptySelection: 'word' } as const;

describe('word detection', () => {
  it.each([
    ['foo-bar baz', 2, [0, 7]],
    ['foo-bar baz', 7, [0, 7]],
    ['$var = 1', 1, [0, 4]],
    ['  ', 1, undefined],
    ['a😀b', 1, [0, 1]],
    ['😀', 0, undefined],
    ['𝐀bc d', 2, [0, 4]],
    ['', 0, undefined],
  ])('finds the word in %j at %i', (line, character, expected) => {
    const span = wordSpanAt(line, character);
    expect(span === undefined ? undefined : [span.start, span.end]).toEqual(expected);
  });

  it('finds quoted strings honoring escapes', () => {
    expect(quotedSpans(`a "b\\"c" 'd' \`e\` "open`)).toEqual([
      { start: 2, end: 8 },
      { start: 9, end: 12 },
      { start: 13, end: 16 },
    ]);
  });
});

describe('target resolution', () => {
  const source = sourceOf('alpha beta\n  gamma\ndelta');
  const texts = (selections: ReturnType<typeof sel>[], options: Parameters<typeof resolveTargets>[2]) =>
    resolveTargets(selections, source, options).map((target) => target.text);

  it('uses the selected text when not empty', () => {
    expect(texts([sel([0, 0], [0, 5])], word)).toEqual(['alpha']);
  });

  it('falls back to the word, the line, or nothing for a caret', () => {
    expect(texts([sel([0, 7])], word)).toEqual(['beta']);
    expect(texts([sel([0, 7])], { scope: 'selection', emptySelection: 'line' })).toEqual(['alpha beta']);
    expect(texts([sel([0, 7])], { scope: 'selection', emptySelection: 'none' })).toEqual([]);
    expect(texts([sel([0, 5])], { scope: 'selection', emptySelection: 'word' })).toEqual(['alpha']);
  });

  it('picks the quoted string around a caret for quoted scope', () => {
    const quoted = sourceOf('x = "a b" + y');
    const found = resolveTargets([sel([0, 6])], quoted, { scope: 'quoted', emptySelection: 'word' });
    expect(found.map((target) => target.text)).toEqual(['"a b"']);
  });

  it('expands to full lines for line scope and merges overlaps', () => {
    expect(texts([sel([0, 3])], { scope: 'line', emptySelection: 'word' })).toEqual(['alpha beta']);
    expect(texts([sel([0, 3], [1, 4]), sel([1, 1])], { scope: 'line', emptySelection: 'word' })).toEqual(['alpha beta\n  gamma']);
    expect(texts([sel([0, 3], [1, 0])], { scope: 'line', emptySelection: 'word' })).toEqual(['alpha beta']);
  });

  it('uses the whole document when nothing is selected, else the selected lines', () => {
    const whole = { scope: 'document', emptySelection: 'word' } as const;
    expect(texts([sel([1, 2])], whole)).toEqual(['alpha beta\n  gamma\ndelta']);
    expect(texts([sel([1, 2], [2, 1]), sel([0, 1])], whole)).toEqual(['  gamma\ndelta']);
  });

  it('gathers only non-empty selections for multi scope', () => {
    expect(texts([sel([0, 0], [0, 5]), sel([1, 3]), sel([2, 0], [2, 5])], { scope: 'multi', emptySelection: 'word' })).toEqual([
      'alpha',
      'delta',
    ]);
  });

  it('describes key ranges for subselection scope, one line once', () => {
    const found = resolveTargets([sel([0, 6], [0, 10]), sel([0, 0]), sel([2, 1], [3, 0])], source, {
      scope: 'subselection',
      emptySelection: 'word',
    });
    expect(found.map((target) => [target.text, target.key])).toEqual([
      ['alpha beta', { start: 6, end: 10 }],
      ['delta', { start: 1, end: 5 }],
    ]);
  });

  it('keeps every caret or selection individually for cursor scope', () => {
    const found = resolveTargets([sel([0, 2]), sel([1, 2], [1, 7])], source, {
      scope: 'cursor',
      emptySelection: 'word',
    });
    expect(found.map((target) => target.text)).toEqual(['', 'gamma']);
  });
});

describe('edit planning', () => {
  it('applies edits and selects the transformed word for caret selections', () => {
    const { text, plan } = simulate({ text: 'foo bar', selections: [sel([0, 5])], options: word, transform: upper });
    expect(text).toBe('foo BAR');
    expect(textBetween(text, plan.selections[0] ?? sel([0, 0]))).toBe('BAR');
  });

  it('keeps selected text selected after the edit', () => {
    const { text, plan } = simulate({ text: 'a foo b', selections: [sel([0, 2], [0, 5])], options: word, transform: upper });
    expect(textBetween(text, plan.selections[0] ?? sel([0, 0]))).toBe('FOO');
  });

  it('shifts later selections on the same line and on later lines', () => {
    const grow = (texts: readonly string[]) => texts.map((value) => ok(`${value}${value}`));
    const selections = [sel([0, 0], [0, 2]), sel([0, 3], [0, 5]), sel([1, 0], [1, 2])];
    const { text, plan } = simulate({ text: 'ab cd\nef', selections, options: word, transform: grow });
    expect(text).toBe('abab cdcd\nefef');
    expect(plan.selections.map((selection) => textBetween(text, selection))).toEqual(['abab', 'cdcd', 'efef']);
  });

  it('handles multi-line replacements that change the line count', () => {
    const split = (texts: readonly string[]) => texts.map(() => ok('x\ny\nz'));
    const { text, plan } = simulate({ text: 'a\nb\nc', selections: [sel([0, 0], [0, 1]), sel([2, 0], [2, 1])], options: word, transform: split });
    expect(text).toBe('x\ny\nz\nb\nx\ny\nz');
    expect(plan.selections.map((selection) => textBetween(text, selection))).toEqual(['x\ny\nz', 'x\ny\nz']);
  });

  it('skips failed and unchanged targets and aggregates one message', () => {
    const mixed = () => [ok('same'), err('bad'), err('bad'), ok('SAME')];
    const selections = [sel([0, 0], [0, 4]), sel([1, 0], [1, 1]), sel([2, 0], [2, 1]), sel([3, 0], [3, 4])];
    const { text, plan } = simulate({ text: 'same\nx\ny\nsame', selections, options: word, transform: mixed });
    expect(text).toBe('same\nx\ny\nSAME');
    expect(plan.edits).toHaveLength(1);
    expect(describeSummary(plan.summary)).toBe('2 of 4 selections skipped: bad');
  });

  it('reports no message when nothing was skipped', () => {
    expect(describeSummary(simulate({ text: 'a', selections: [sel([0, 0], [0, 1])], options: word, transform: upper }).plan.summary)).toBeUndefined();
  });

  it('deletes whole lines for subselection commands returning empty output', () => {
    const drop = (texts: readonly string[]) => texts.map((value, index) => ok(index === 1 ? '' : value));
    const options = { scope: 'subselection', emptySelection: 'word' } as const;
    expect(simulate({ text: 'a\nb\nc', selections: [sel([0, 0]), sel([1, 0]), sel([2, 0])], options, transform: drop }).text).toBe('a\nc');
    const dropLast = (texts: readonly string[]) => texts.map((value, index) => ok(index === 2 ? '' : value));
    expect(simulate({ text: 'a\nb\nc', selections: [sel([0, 0]), sel([1, 0]), sel([2, 0])], options, transform: dropLast }).text).toBe('a\nb');
    const dropOnly = (texts: readonly string[]) => texts.map(() => ok(''));
    expect(simulate({ text: 'a', selections: [sel([0, 0])], options, transform: dropOnly }).text).toBe('');
  });
});

describe('minimal edits and position mapping', () => {
  it('limits the edit to the changed middle', () => {
    const edit = minimalEdit(position(0, 10), 'hello world', 'hello there');
    expect(edit?.newText).toBe('there');
    expect(edit?.range.start).toEqual(position(0, 16));
    expect(minimalEdit(position(0, 0), 'same', 'same')).toBeUndefined();
  });

  it('does not split surrogate pairs when trimming', () => {
    const edit = minimalEdit(position(0, 0), 'a😀', 'a😁');
    expect(edit?.newText).toBe('😁');
    expect(edit?.range.end).toEqual(position(0, 3));
  });

  it('advances positions across newlines', () => {
    expect(advance(position(1, 4), 'a\nbc')).toEqual(position(2, 2));
  });

  it('moves a caret at an insertion point after the inserted text', () => {
    const insert = { range: { start: position(0, 2), end: position(0, 2) }, newText: '   ' };
    expect(mapPosition(position(0, 2), [insert])).toEqual(position(0, 5));
    expect(mapPosition(position(0, 1), [insert])).toEqual(position(0, 1));
  });
});
