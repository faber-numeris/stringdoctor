// Command table for the "case" group: switch, toggles, direct conversions, invert, title case.
// Example: 'case.toggleSnakeCamel' turns foo_bar into fooBar and back.
// Edge cases: `case.switch` accepts args.cycle (comma-separated ids) for user-defined custom actions.
import { type Command, perText, perTextPure, type RunContext } from '../command';
import type { Result } from '../result';
import { CASE_FORMATS } from './formats';
import { capitalizeFirst, invertCase, toTitleCase } from './textCase';
import { convertCase, nextInCycle, toggleCase } from './switchCase';

const TOGGLES: readonly (readonly [string, string, string])[] = [
  ['toggleScreamingCamel', 'SCREAMING_SNAKE_CASE', 'camelCase'],
  ['toggleSnakeCamel', 'snake_case', 'camelCase'],
  ['toggleKebabSnake', 'kebab-case', 'snake_case'],
  ['toggleKebabCamel', 'kebab-case', 'camelCase'],
  ['toggleDotCamel', 'dot.case', 'camelCase'],
  ['togglePascalCamel', 'PascalCase', 'camelCase'],
  ['toggleLowerWordsCamel', 'words lowercase', 'camelCase'],
  ['toggleFirstCapitalizedCamel', 'First word capitalized', 'camelCase'],
  ['toggleCapitalizedWordsCamel', 'Words Capitalized', 'camelCase'],
];

const DIRECT_FORMATS: readonly (readonly [string, string])[] = [
  ['toCamel', 'camelCase'],
  ['toPascal', 'PascalCase'],
  ['toSnake', 'snake_case'],
  ['toKebab', 'kebab-case'],
  ['toScreamingSnake', 'SCREAMING_SNAKE_CASE'],
  ['toCapitalizedSnake', 'Capitalized_Snake_Case'],
  ['toSpringBootEnv', 'Spring Boot System Env Variable'],
];

function caseOptions(context: RunContext): { readonly acronyms: 'preserve' | 'normalize' } {
  return { acronyms: context.settings.caseAcronyms };
}

function resolveCycle(context: RunContext): readonly string[] {
  const override = context.args['cycle'];
  return override === undefined ? context.settings.caseCycle : override.split(',').map((id) => id.trim());
}

function switchRun(text: string, context: RunContext): Result<string> {
  return nextInCycle(text, resolveCycle(context), caseOptions(context));
}

function titleOf(formatId: string): string {
  return CASE_FORMATS.find((format) => format.id === formatId)?.title ?? formatId;
}

const switchCommand: Command = {
  id: 'case.switch', title: 'Switch case', group: 'case', scope: 'selection', run: perText(switchRun),
};

const toggleCommands: readonly Command[] = TOGGLES.map(([name, first, second]) => ({
  id: `case.${name}`,
  title: `Toggle ${titleOf(first)} / ${titleOf(second)}`,
  group: 'case',
  scope: 'selection',
  run: perText((text, context) => toggleCase(text, [first, second], caseOptions(context))),
}));

const directCommands: readonly Command[] = DIRECT_FORMATS.map(([name, formatId]) => ({
  id: `case.${name}`,
  title: `To ${titleOf(formatId)}`,
  group: 'case',
  scope: 'selection',
  run: perText((text, context) => convertCase(text, formatId, caseOptions(context))),
}));

function simple(id: string, title: string, transform: (text: string) => string): Command {
  return { id: `case.${id}`, title, group: 'case', scope: 'selection', run: perTextPure(transform) };
}

export const CASE_COMMANDS: readonly Command[] = [
  switchCommand,
  ...toggleCommands,
  ...directCommands,
  simple('capitalize', 'Capitalize', capitalizeFirst),
  simple('lower', 'lower case', (text) => text.toLowerCase()),
  simple('upper', 'UPPER CASE', (text) => text.toUpperCase()),
  simple('invert', 'Invert case', invertCase),
  simple('title', 'Title Case', toTitleCase),
];
