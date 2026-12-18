import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CASE_COMMANDS } from '../../src/core/case/commands';
import type { Command } from '../../src/core/command';
import { ESCAPE_COMMANDS } from '../../src/core/escape/commands';
import { FILTER_COMMANDS } from '../../src/core/filter/commands';
import { MISC_COMMANDS } from '../../src/core/misc/commands';
import { NUMBERS_COMMANDS } from '../../src/core/numbers/commands';
import { BUILTIN_RECIPES } from '../../src/core/recipes/builtins';
import { runRecipe, validateRecipe } from '../../src/core/recipes/engine';
import type { Recipe } from '../../src/core/recipes/types';
import { SORT_COMMANDS } from '../../src/core/sort/commands';
import { checkProperty, makeContext } from '../helpers';

const ALL_COMMANDS: readonly Command[] = [
  ...CASE_COMMANDS,
  ...ESCAPE_COMMANDS,
  ...FILTER_COMMANDS,
  ...MISC_COMMANDS,
  ...NUMBERS_COMMANDS,
  ...SORT_COMMANDS,
];
const LOOKUP = new Map(ALL_COMMANDS.map((command) => [command.id, command]));

function runBuiltin(id: string, input: readonly string[]) {
  const recipe = BUILTIN_RECIPES.find((item) => item.id === id);
  if (recipe === undefined) throw new Error(`Missing builtin ${id}`);
  return runRecipe({ recipe, input, context: makeContext(), lookup: LOOKUP });
}

describe('recipe validation', () => {
  it('validates all 5 built-in recipes cleanly', () => {
    expect(BUILTIN_RECIPES).toHaveLength(5);
    for (const recipe of BUILTIN_RECIPES) {
      expect(validateRecipe(recipe, LOOKUP)).toEqual({ ok: true, value: recipe });
    }
  });

  it('reports empty fields, unknown ops and missing required args', () => {
    const bad: Recipe = {
      id: '',
      title: ' ',
      steps: [{ op: 'nope.missing' }, { op: 'filter.grep' }],
    };
    const result = validateRecipe(bad, LOOKUP);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toEqual([
      'Recipe id must not be empty',
      'Recipe title must not be empty',
      'Step #1 (nope.missing): unknown command',
      'Step #2 (filter.grep): missing required argument "pattern"',
    ]);
    expect(validateRecipe({ id: 'x', title: 'X', steps: [] }, LOOKUP).ok).toBe(false);
  });
});

describe('recipe execution', () => {
  it('runs builtin.clean-ids', () => {
    expect(runBuiltin('builtin.clean-ids', ['  b \n\n a \n b \n c '])).toEqual({ ok: true, value: ['a,b,c'] });
  });

  it('runs builtin.sorted-unique-lines', () => {
    expect(runBuiltin('builtin.sorted-unique-lines', ['  z \n A \n z '])).toEqual({ ok: true, value: ['A\nz'] });
  });

  it('runs builtin.sql-in-list escaping quotes', () => {
    expect(runBuiltin('builtin.sql-in-list', ["  O'Reilly \n\n Bob "])).toEqual({ ok: true, value: ["('O''Reilly', 'Bob')"] });
  });

  it('runs builtin.json-pretty-to-minified', () => {
    expect(runBuiltin('builtin.json-pretty-to-minified', ['  {\n  "a": 1\n}  '])).toEqual({ ok: true, value: ['{"a":1}'] });
  });

  it('runs builtin.slugify', () => {
    expect(runBuiltin('builtin.slugify', ['  Café Crème  '])).toEqual({ ok: true, value: ['cafe-creme'] });
  });

  it('stops at the first failing step and names it', () => {
    const recipe: Recipe = {
      id: 'fail',
      title: 'Fail',
      steps: [{ op: 'filter.trim' }, { op: 'numbers.increment' }, { op: 'case.upper' }],
    };
    const result = runRecipe({ recipe, input: ['  hello  '], context: makeContext(), lookup: LOOKUP });
    expect(result).toEqual({ ok: false, error: 'Step #2 (numbers.increment) failed: No numbers found' });
  });

  it('errors on empty steps or unknown step op', () => {
    expect(runRecipe({ recipe: { id: 'e', title: 'E', steps: [] }, input: ['a'], context: makeContext(), lookup: LOOKUP }).ok).toBe(false);
    expect(runRecipe({ recipe: { id: 'u', title: 'U', steps: [{ op: 'bad' }] }, input: ['a'], context: makeContext(), lookup: LOOKUP }).ok).toBe(false);
  });

  it('matches manual composition of steps', () => {
    const ops = ['filter.trim', 'case.toSnake', 'case.toKebab', 'case.upper', 'escape.diacriticsToAscii'] as const;
    checkProperty(fc.property(fc.array(fc.constantFrom(...ops), { minLength: 1, maxLength: 5 }), fc.string(), (chosen, text) => {
      const recipe: Recipe = { id: 'p', title: 'P', steps: chosen.map((op) => ({ op })) };
      const context = makeContext();
      const viaRecipe = runRecipe({ recipe, input: [text], context, lookup: LOOKUP });
      let manual: readonly string[] = [text];
      for (const op of chosen) {
        const outcomes = LOOKUP.get(op)?.run(manual, context) ?? [];
        manual = outcomes.map((outcome) => (outcome.ok ? outcome.value : ''));
      }
      expect(viaRecipe).toEqual({ ok: true, value: manual });
    }));
  });
});
