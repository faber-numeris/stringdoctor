import { describe, expect, it } from 'vitest';
import { replacePreservingCase } from '../../src/core/case/casePreservingReplace';

const acronyms = 'preserve' as const;

describe('replacePreservingCase', () => {
  it('rewrites every case style of a multi-word identifier', () => {
    const text = 'fooBar FooBar foo_bar FOO_BAR Foo_Bar foo-bar FOO-BAR foo.bar foo bar Foo Bar';
    const result = replacePreservingCase({ text, find: 'fooBar', replace: 'bazQux', acronyms });
    expect(result).toEqual({
      ok: true,
      value: {
        text: 'bazQux BazQux baz_qux BAZ_QUX Baz_Qux baz-qux BAZ-QUX baz.qux baz qux Baz Qux',
        count: 10,
      },
    });
  });

  it('matches camelCase sub-identifiers without clobbering unrelated substrings', () => {
    expect(replacePreservingCase({ text: 'myFooBarBaz', find: 'fooBar', replace: 'bazQux', acronyms })).toEqual({
      ok: true,
      value: { text: 'myBazQuxBaz', count: 1 },
    });
    expect(replacePreservingCase({ text: 'foobar barfoo', find: 'bar', replace: 'qux', acronyms })).toEqual({
      ok: true,
      value: { text: 'foobar barfoo', count: 0 },
    });
  });

  it('handles single-word case variants, 3-word identifiers and mixed-separator guard', () => {
    expect(replacePreservingCase({ text: 'foo Foo FOO fooBar myFoo', find: 'foo', replace: 'bar', acronyms })).toEqual({
      ok: true,
      value: { text: 'bar Bar BAR barBar myBar', count: 5 },
    });
    expect(replacePreservingCase({ text: 'foo_bar_baz', find: 'fooBarBaz', replace: 'oneTwoThree', acronyms })).toEqual({
      ok: true,
      value: { text: 'one_two_three', count: 1 },
    });
    expect(replacePreservingCase({ text: 'a_b-c', find: 'aBC', replace: 'xYZ', acronyms })).toEqual({
      ok: true,
      value: { text: 'a_b-c', count: 0 },
    });
    expect(replacePreservingCase({ text: 'fooBar', find: 'fooBar', replace: '---', acronyms })).toEqual({
      ok: true,
      value: { text: '---', count: 1 },
    });
  });

  it('errors cleanly when search text has no words', () => {
    expect(replacePreservingCase({ text: 'hello', find: '---', replace: 'x', acronyms }).ok).toBe(false);
  });
});
