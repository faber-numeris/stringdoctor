// Validates and runs recipe pipelines using pure Result composition.
// Example: runRecipe({ recipe, input: [' b \n a '], context, lookup }) -> ok(['a\nb']).
// Edge cases: stops at the first failing step with its 1-based step number, op name and reason.
import type { Command, Outcome, RunContext } from '../command';
import { andThen, err, ok, type Result } from '../result';
import type { Recipe, RecipeStep } from './types';

export type CommandLookup = ReadonlyMap<string, Command>;

export interface RunRecipeRequest {
  readonly recipe: Recipe;
  readonly input: readonly string[];
  readonly context: RunContext;
  readonly lookup: CommandLookup;
}

function stepDiagnostics(step: RecipeStep, index: number, lookup: CommandLookup): string[] {
  const command = lookup.get(step.op);
  const prefix = `Step #${String(index + 1)} (${step.op})`;
  if (command === undefined) {return [`${prefix}: unknown command`];}
  const args = step.args ?? {};
  return (command.inputs ?? [])
    .filter((input) => input.defaultValue === undefined && args[input.name] === undefined)
    .map((input) => `${prefix}: missing required argument "${input.name}"`);
}

export function validateRecipe(recipe: Recipe, lookup: CommandLookup): Result<Recipe, readonly string[]> {
  const errors: string[] = [];
  if (recipe.id.trim() === '') {errors.push('Recipe id must not be empty');}
  if (recipe.title.trim() === '') {errors.push('Recipe title must not be empty');}
  if (recipe.steps.length === 0) {errors.push('Recipe must contain at least one step');}
  recipe.steps.forEach((step, index) => {
    errors.push(...stepDiagnostics(step, index, lookup));
  });
  return errors.length === 0 ? ok(recipe) : err(errors);
}

function collectValues(outcomes: readonly Outcome[], label: string): Result<readonly string[]> {
  const values: string[] = [];
  for (const outcome of outcomes) {
    if (!outcome.ok) {return err(`${label} failed: ${outcome.error}`);}
    values.push(outcome.value);
  }
  return ok(values);
}

interface StepRequest {
  readonly texts: readonly string[];
  readonly step: RecipeStep;
  readonly index: number;
  readonly context: RunContext;
  readonly lookup: CommandLookup;
}

function runStep(request: StepRequest): Result<readonly string[]> {
  const label = `Step #${String(request.index + 1)} (${request.step.op})`;
  const command = request.lookup.get(request.step.op);
  if (command === undefined) {return err(`${label}: unknown command`);}
  const stepContext: RunContext = { ...request.context, args: { ...request.context.args, ...(request.step.args ?? {}) } };
  return collectValues(command.run(request.texts, stepContext), label);
}

export function runRecipe(request: RunRecipeRequest): Result<readonly string[]> {
  const { recipe, input, context, lookup } = request;
  if (recipe.steps.length === 0) {return err('Recipe must contain at least one step');}
  return recipe.steps.reduce<Result<readonly string[]>>(
    (current, step, index) => andThen(current, (texts) => runStep({ texts, step, index, context, lookup })),
    ok(input),
  );
}
