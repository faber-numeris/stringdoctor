import { describe, expect, it } from 'vitest';
import { CASE_COMMANDS } from '../../src/core/case/commands';
import { invertCase, toTitleCase } from '../../src/core/case/textCase';
import { createRunner, makeContext } from '../helpers';

const run = (id: string, input: string[], args: Record<string, string> = {}) =>
  createRunner(CASE_COMMANDS, makeContext({}, args))(id, input);

describe('case commands', () => {
  it('switch case moves each selection independently', () => {
    expect(run('case.switch', ['fooBar', 'foo-bar'])).toEqual(['foo-bar', 'FOO-BAR']);
  });

  it('switch case honors a custom cycle from args', () => {
    expect(run('case.switch', ['foo_bar'], { cycle: 'snake_case,PascalCase' })).toEqual(['FooBar']);
  });

  it('switch case reports an error for an unknown format in the cycle', () => {
    expect(run('case.switch', ['x'], { cycle: 'nope' })[0]).toMatch(/^ERR:/);
  });

  it.each([
    ['case.toggleSnakeCamel', 'foo_bar', 'fooBar'],
    ['case.toggleScreamingCamel', 'FOO_BAR', 'fooBar'],
    ['case.toggleKebabSnake', 'foo-bar', 'foo_bar'],
    ['case.toCamel', 'foo_bar', 'fooBar'],
    ['case.toPascal', 'foo_bar', 'FooBar'],
    ['case.toSnake', 'fooBar', 'foo_bar'],
    ['case.toKebab', 'fooBar', 'foo-bar'],
    ['case.toScreamingSnake', 'fooBar', 'FOO_BAR'],
    ['case.toCapitalizedSnake', 'fooBar', 'Foo_Bar'],
    ['case.toSpringBootEnv', 'my.prop-name[0]', 'MY_PROP_NAME_0'],
    ['case.capitalize', 'foo bar', 'Foo bar'],
    ['case.lower', 'FoO', 'foo'],
    ['case.upper', 'FoO', 'FOO'],
    ['case.invert', 'aBc', 'AbC'],
  ])('%s turns %j into %j', (id, input, expected) => {
    expect(run(id, [input])).toEqual([expected]);
  });

  it('invert case leaves characters whose mapping changes length', () => {
    expect(invertCase('ßa')).toBe('ßA');
  });

  it('title case keeps small words lowercase except at the edges', () => {
    expect(toTitleCase('the lord of the rings')).toBe('The Lord of the Rings');
    expect(toTitleCase('  war and peace  ')).toBe('  War and Peace  ');
    expect(toTitleCase('')).toBe('');
  });
});
