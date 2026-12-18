// Unit tests for Phase 3 developer utilities (`util.*`): cron, units, bases, reflow, affix.
import { describe, expect, it } from 'vitest';
import { UTIL_COMMANDS } from '../../../src/core/extras/util/commands';
import { togglePxRem } from '../../../src/core/extras/util/units';
import { createRunner, makeContext } from '../../helpers';

const run = (id: string, text: string, args: Record<string, string> = {}) =>
  createRunner(UTIL_COMMANDS, makeContext({}, args))(id, [text])[0] ?? '';

describe('cron explainer', () => {
  it('explains fixed times, steps, ranges, lists, and named months/weekdays', () => {
    expect(run('util.explainCron', '* * * * *')).toBe('Every minute');
    expect(run('util.explainCron', '0 9 * * 1-5')).toBe('At 09:00, Monday through Friday');
    expect(run('util.explainCron', '*/15 * * * *')).toBe('every 15 minutes');
    expect(run('util.explainCron', '30 14 1,15 JAN,DEC 0,7')).toBe(
      'At 14:30, on day 1, 15 of the month, in January, December, Sunday, Sunday',
    );
    expect(run('util.explainCron', '0-30/10 9-17 * JAN-MAR 1-5')).toBe(
      'every 10 minutes (0 through 30), hour 9 through 17, in January through March, Monday through Friday',
    );
    expect(run('util.explainCron', '* 9 * * *')).toBe('every minute, hour 9');
  });

  it('rejects invalid field counts, out-of-range numbers, reversed ranges, and bad steps', () => {
    expect(run('util.explainCron', '* * *')).toMatch(/^ERR:Expected 5 cron fields/);
    expect(run('util.explainCron', '65 * * * *')).toMatch(/^ERR:minute value 65/);
    expect(run('util.explainCron', '0 9 * * 5-1')).toMatch(/^ERR:Reversed day of week range/);
    expect(run('util.explainCron', '*/0 * * * *')).toMatch(/^ERR:Invalid minute step/);
    expect(run('util.explainCron', '0 9 * FOO *')).toMatch(/^ERR:Invalid month value/);
  });
});

describe('unit, radix, and duration toggles', () => {
  it('toggles bytes <-> human-readable size', () => {
    expect(run('util.toggleBytes', '1536')).toBe('1.5 KB');
    expect(run('util.toggleBytes', '1.5 KB')).toBe('1536');
    expect(run('util.toggleBytes', '1048576')).toBe('1 MB');
    expect(run('util.toggleBytes', '2 GiB')).toBe('2147483648');
    expect(run('util.toggleBytes', 'abc')).toMatch(/^ERR:Expected/);
    expect(run('util.toggleBytes', '10 XB')).toMatch(/^ERR:Unknown byte unit/);
  });

  it('toggles px <-> rem', () => {
    expect(run('util.togglePxRem', '24px')).toBe('1.5rem');
    expect(run('util.togglePxRem', '1.5rem')).toBe('24px');
    expect(run('util.togglePxRem', '16em')).toMatch(/^ERR:Expected length/);
  });

  it('converts arbitrarily large integers between bin, oct, dec, and hex', () => {
    expect(run('util.toHex', '255')).toBe('0xff');
    expect(run('util.toBinary', '0xff')).toBe('0b11111111');
    expect(run('util.toOctal', '0b101010')).toBe('0o52');
    expect(run('util.toDecimal', '-0x1fffffffffffff')).toBe('-9007199254740991');
    expect(run('util.toHex', 'not-a-number')).toMatch(/^ERR:Expected integer/);
  });

  it('toggles duration expressions and seconds', () => {
    expect(run('util.toggleDuration', '1h30m')).toBe('5400s');
    expect(run('util.toggleDuration', '5400s')).toBe('1h30m');
    expect(run('util.toggleDuration', '90061')).toBe('1d1h1m1s');
    expect(run('util.toggleDuration', '0.5')).toBe('500ms');
    expect(run('util.toggleDuration', 'bad')).toMatch(/^ERR:Expected duration/);
  });
});

describe('line reflow and prefix/suffix utilities', () => {
  it('reflows paragraphs and preserves comment prefixes across paragraph breaks', () => {
    const input = [
      '// This is a very long comment sentence that needs wrapping cleanly',
      '// across multiple lines.',
      '//',
      '# Next section using hash comments with plenty of words here.',
      '',
      '-- SQL note that also wraps cleanly.',
    ].join('\n');

    expect(run('util.reflowLines', input, { width: '32' })).toBe([
      '// This is a very long comment',
      '// sentence that needs wrapping',
      '// cleanly across multiple',
      '// lines.',
      '//',
      '# Next section using hash',
      '# comments with plenty of words',
      '# here.',
      '',
      '-- SQL note that also wraps',
      '-- cleanly.',
    ].join('\n'));
    expect(run('util.reflowLines', 'hello world', { width: '5' })).toMatch(/^ERR:Width/);
  });

  it('adds prefix and suffix to every line', () => {
    expect(run('util.affixLines', 'one\ntwo', { prefix: '<li>', suffix: '</li>' })).toBe('<li>one</li>\n<li>two</li>');
  });

  it('handles duration zero/compound, default reflow width, and default affixes', () => {
    expect(run('util.toggleDuration', '0')).toBe('0s');
    expect(run('util.toggleDuration', '2d 3h 4m 5s 500ms')).toBe('183845.5s');
    expect(run('util.toggleDuration', '500ms')).toBe('0.5s');
    expect(run('util.toggleBytes', '0')).toBe('0 B');
    expect(run('util.toggleBytes', '512 B')).toBe('512');
    expect(run('util.togglePxRem', '-1.5rem')).toBe('-24px');
    expect(togglePxRem('16px', 0).ok).toBe(false);
    expect(run('util.toDecimal', '+0b101')).toBe('5');
    expect(run('util.reflowLines', '  indented words\n\nplain single\n  another block\n')).toContain('indented words');
    expect(run('util.reflowLines', 'word\nsuperlongunbreakabletoken here', { width: '12' })).toBe('word\nsuperlongunbreakabletoken\nhere');
    expect(run('util.reflowLines', 'word', { width: 'bad' })).toMatch(/^ERR:Expected integer/);
    expect(run('util.affixLines', 'one\ntwo')).toBe('one\ntwo');
  });
});
