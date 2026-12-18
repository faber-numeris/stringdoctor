import { describe, expect, it } from 'vitest';
import { ALIGN_COMMANDS } from '../../src/core/align/commands';
import { splitFields } from '../../src/core/align/table';
import { displayWidth, padToWidth, visualColumn } from '../../src/core/text/width';
import { createRunner, makeContext } from '../helpers';

const run = (id: string, input: string[], args: Record<string, string> = {}) =>
  createRunner(ALIGN_COMMANDS, makeContext({}, args))(id, input);

describe('display width', () => {
  it.each([['abc', 3], ['日本語', 6], ['e\u0301', 1], ['😀', 2], ['한글', 4], ['', 0], ['ｱ', 1], ['Ａ', 2]])('measures %j as %i', (text, width) => {
    expect(displayWidth(text)).toBe(width);
  });

  it('expands tabs to the next tab stop', () => {
    expect(visualColumn('a\tb', 4)).toBe(5);
    expect(visualColumn('\t', 4)).toBe(4);
  });

  it('pads left, right and center', () => {
    expect(padToWidth('ab', 5, 'left')).toBe('ab   ');
    expect(padToWidth('ab', 5, 'right')).toBe('   ab');
    expect(padToWidth('ab', 5, 'center')).toBe(' ab  ');
  });
});

describe('align carets', () => {
  it('pads lines so the keys start at the same visual column', () => {
    const context = { ...makeContext(), keys: [{ start: 1, end: 1 }, { start: 3, end: 3 }, { start: 1, end: 1 }] };
    const command = ALIGN_COMMANDS.find((candidate) => candidate.id === 'align.carets');
    const result = command?.run(['a=1', 'abc=2', '\t=3'], context).map((outcome) => (outcome.ok ? outcome.value : outcome.error));
    expect(result).toEqual(['a   =1', 'abc =2', '\t=3']);
  });

  it('asks for carets when none are given', () => {
    expect(run('align.carets', ['a'])[0]).toMatch(/^ERR:/);
  });
});

describe('table formatting', () => {
  it('aligns comma separated columns', () => {
    expect(run('align.table', ['a,bbb\ncc,d'], { separator: ',' })).toEqual(['a , bbb\ncc, d']);
  });

  it('aligns right and center', () => {
    expect(run('align.table', ['a,bbb\ncc,d'], { separator: ',', alignment: 'right' })).toEqual([' a, bbb\ncc,   d']);
    expect(run('align.table', ['a,bbb\ncc,d'], { separator: ',', alignment: 'center' })).toEqual(['a , bbb\ncc,  d']);
  });

  it('sorts by a column', () => {
    expect(run('align.table', ['b,2\na,10\nc,1'], { separator: ',', sortColumn: '2' })).toEqual(['c, 1\nb, 2\na, 10']);
  });

  it('handles space, tab and named separators', () => {
    expect(run('align.table', ['a   bb\nccc d'], { separator: ' ' })).toEqual(['a   bb\nccc d']);
    expect(run('align.table', ['a\tbb\nccc\td'], { separator: 'tab' })).toEqual(['a   bb\nccc d']);
    expect(run('align.table', ['a|b\ncc|d'], { separator: '|' })).toEqual(['a | b\ncc| d']);
  });

  it('keeps quoted fields intact and pads missing cells', () => {
    expect(splitFields('"a,b",c', ',')).toEqual(['"a,b"', 'c']);
    expect(run('align.table', ['x,y,z\nlonger'], { separator: ',' })).toEqual(['x     , y, z\nlonger']);
  });

  it('reports bad arguments', () => {
    expect(run('align.table', ['a'], { alignment: 'up' })[0]).toMatch(/^ERR:Alignment/);
    expect(run('align.table', ['a'], { sortColumn: 'x' })[0]).toMatch(/^ERR:Sort column/);
    expect(run('align.table', ['a'], { separator: '' })[0]).toMatch(/^ERR:Separator/);
  });
});

describe('text alignment', () => {
  it('aligns lines to the widest line', () => {
    expect(run('align.textRight', ['a\nbbb'])).toEqual(['  a\nbbb']);
    expect(run('align.textCenter', ['a\nbbb'])).toEqual([' a\nbbb']);
    expect(run('align.textLeft', ['  a\nbbb'])).toEqual(['a\nbbb']);
  });
});
