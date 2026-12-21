// Command table for the "misc" group. Editor-only actions (select occurrences, CamelHumps) live in the adapter.
// Example: 'misc.cycleQuotes' turns "a" into 'a' into `a` and back to "a".
// Edge cases: swap commands operate on first/last items; path separators pick the direction automatically.
import { type Command, type CommandRun, type InputSpec, perText, perTextPure, succeedAll } from '../command';
import { cycleQuote, educateQuotes, straightenQuotes, swapQuote } from './quotes';
import * as swap from './swap';

const DELIMITER_INPUT: InputSpec = { name: 'delimiter', prompt: 'Token delimiter', kind: 'text', defaultValue: ',' };
const FIND_INPUT: InputSpec = { name: 'find', prompt: 'Text to replace in the copy', kind: 'text' };
const REPLACE_INPUT: InputSpec = { name: 'replace', prompt: 'Replacement', kind: 'text' };
const PREFIX_INPUT: InputSpec = { name: 'prefix', prompt: 'Prefix', kind: 'text', defaultValue: '' };
const SUFFIX_INPUT: InputSpec = { name: 'suffix', prompt: 'Suffix', kind: 'text', defaultValue: '' };

function switchPathSeparators(text: string): string {
  return text.includes('\\') ? text.replaceAll('\\', '/') : text.replaceAll('/', '\\');
}

const swapTokensRun: CommandRun = perTextPure((text, context) => swap.swapTokens(text, context.args['delimiter'] ?? ','));

const duplicateReplaceRun: CommandRun = perTextPure((text, context) => {
  const find = context.args['find'] ?? '';
  const replaced = find === '' ? text : text.replaceAll(find, context.args['replace'] ?? '');
  return `${text}\n${replaced}`;
});

const swapSelectionsRun: CommandRun = (input) => succeedAll(swap.rotateTexts(input));

const wrapRun: CommandRun = perTextPure((text, context) => {
  const prefix = context.args['prefix'] ?? '';
  const suffix = context.args['suffix'] ?? '';
  return `${prefix}${text}${suffix}`;
});

type Spec = Omit<Command, 'group'>;

function define(spec: Spec): Command {
  return { ...spec, id: `misc.${spec.id}`, group: 'misc' };
}

export const MISC_COMMANDS: readonly Command[] = [
  define({ id: 'reverseLetters', title: 'Reverse letters', scope: 'selection', run: perTextPure(swap.reverseLetters) }),
  define({ id: 'swapWords', title: 'Swap words', scope: 'line', run: perTextPure(swap.swapWords) }),
  define({ id: 'swapCharacters', title: 'Swap characters', scope: 'selection', run: perTextPure(swap.swapCharacters) }),
  define({ id: 'swapLines', title: 'Swap lines', scope: 'line', run: perTextPure(swap.swapLines) }),
  define({ id: 'swapTokens', title: 'Swap tokens', scope: 'line', inputs: [DELIMITER_INPUT], run: swapTokensRun }),
  define({ id: 'swapSelections', title: 'Swap selections', scope: 'multi', run: swapSelectionsRun }),
  define({ id: 'cycleQuotes', title: 'Cycle quotes " \' `', scope: 'quoted', run: perText(cycleQuote) }),
  define({ id: 'swapQuotes', title: 'Swap quotes " <-> \'', scope: 'quoted', run: perText(swapQuote) }),
  define({ id: 'straightenQuotes', title: 'Straighten quotes', scope: 'selection', run: perTextPure(straightenQuotes) }),
  define({ id: 'educateQuotes', title: 'Educate quotes', scope: 'selection', run: perTextPure(educateQuotes) }),
  define({ id: 'switchPathSeparators', title: 'Switch path separators', scope: 'selection', run: perTextPure(switchPathSeparators) }),
  define({ id: 'duplicateAndReplace', title: 'Duplicate line/selection and replace', scope: 'line', inputs: [FIND_INPUT, REPLACE_INPUT], run: duplicateReplaceRun }),
  define({ id: 'wrap', title: 'Wrap with prefix / suffix', scope: 'selection', inputs: [PREFIX_INPUT, SUFFIX_INPUT], run: wrapRun }),
];
