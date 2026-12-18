// Command table for the "numbers" group.
// Example: 'numbers.increment' turns "v9" into "v10"; 'numbers.incrementBy' asks for the amount.
// Edge cases: step comes from args.amount (prompt/recipe) or the `increment.step` setting; non-integers are rejected.
import { type Command, type CommandRun, failAll, type InputSpec, type Outcome, perText, type RunContext } from '../command';
import { err, ok, type Result } from '../result';
import { createSequence, duplicateAndStep, makeNumbersUnique, stepNumbers } from './operations';
import type { DecimalHandling } from './findNumbers';

const AMOUNT_INPUT: InputSpec = { name: 'amount', prompt: 'Amount', kind: 'number', defaultValue: '1' };
const INTEGER_PATTERN = /^-?\d+$/u;

function handlingOf(context: RunContext): DecimalHandling {
  return context.settings.incrementDecimals ? 'decimals' : 'integers';
}

function parseStep(raw: string): Result<bigint> {
  return INTEGER_PATTERN.test(raw.trim()) ? ok(BigInt(raw.trim())) : err(`Step must be an integer: ${raw}`);
}

function stepFor(context: RunContext, direction: 1 | -1, source: 'setting' | 'input'): Result<bigint> {
  const raw = source === 'input' ? context.args['amount'] ?? '1' : String(context.settings.incrementStep);
  const parsed = parseStep(raw);
  return parsed.ok ? ok(parsed.value * BigInt(direction)) : parsed;
}

type TextOperation = (text: string, step: bigint, handling: DecimalHandling) => Result<string>;

function perTextWithStep(operation: TextOperation, direction: 1 | -1, source: 'setting' | 'input'): CommandRun {
  return perText((text, context) => {
    const step = stepFor(context, direction, source);
    return step.ok ? operation(text, step.value, handlingOf(context)) : step;
  });
}

type GroupOperation = (texts: readonly string[], step: bigint, handling: DecimalHandling) => readonly Result<string>[];

function groupWithStep(operation: GroupOperation): CommandRun {
  return (input, context): readonly Outcome[] => {
    const step = stepFor(context, 1, 'setting');
    return step.ok ? operation(input, step.value, handlingOf(context)) : failAll(input.length, step.error);
  };
}

type CommandSpec = Omit<Command, 'group'>;

function command(spec: CommandSpec): Command {
  return { ...spec, id: `numbers.${spec.id}`, group: 'numbers' };
}

function stepper(operation: TextOperation, direction: 1 | -1, source: 'setting' | 'input'): CommandRun {
  return perTextWithStep(operation, direction, source);
}

export const NUMBERS_COMMANDS: readonly Command[] = [
  command({ id: 'increment', title: 'Increment numbers', scope: 'selection', run: stepper(stepNumbers, 1, 'setting') }),
  command({ id: 'decrement', title: 'Decrement numbers', scope: 'selection', run: stepper(stepNumbers, -1, 'setting') }),
  command({ id: 'incrementBy', title: 'Increment numbers by...', scope: 'selection', run: stepper(stepNumbers, 1, 'input'), inputs: [AMOUNT_INPUT] }),
  command({ id: 'decrementBy', title: 'Decrement numbers by...', scope: 'selection', run: stepper(stepNumbers, -1, 'input'), inputs: [AMOUNT_INPUT] }),
  command({ id: 'duplicateIncrement', title: 'Duplicate and increment', scope: 'line', run: stepper(duplicateAndStep, 1, 'setting') }),
  command({ id: 'duplicateDecrement', title: 'Duplicate and decrement', scope: 'line', run: stepper(duplicateAndStep, -1, 'setting') }),
  command({ id: 'createSequence', title: 'Create sequence', scope: 'multi', run: groupWithStep(createSequence) }),
  command({ id: 'incrementDuplicates', title: 'Increment duplicate numbers', scope: 'multi', run: groupWithStep(makeNumbersUnique) }),
];
