// Command table for Phase 3 utilities (`util.*`): cron explainer, unit/base toggles, reflow, affix.
// Example: `util.explainCron` turns `'0 9 * * 1-5'` into plain English.
import { type Command, type InputSpec, perText, perTextPure } from '../../command';
import { err, ok, type Result } from '../../result';
import { explainCron } from './cron';
import { affixLines, reflowLines } from './lines';
import { convertBase, toggleBytes, toggleDuration, togglePxRem } from './units';

const DEFAULT_WIDTH = 80;

const WIDTH_INPUTS: readonly InputSpec[] = [
  { name: 'width', prompt: 'Column width (10-1000)', kind: 'number', defaultValue: '80' },
];

const AFFIX_INPUTS: readonly InputSpec[] = [
  { name: 'prefix', prompt: 'Prefix for every line', kind: 'text', defaultValue: '' },
  { name: 'suffix', prompt: 'Suffix for every line', kind: 'text', defaultValue: '' },
];

type Spec = Omit<Command, 'group'>;

function define(spec: Spec): Command {
  return { ...spec, id: `util.${spec.id}`, group: 'util' };
}

function sel(id: string, title: string, fn: (text: string) => Result<string>): Command {
  return define({ id, title, scope: 'selection', run: perText(fn) });
}

function parseWidth(raw: string | undefined): Result<number> {
  if (raw === undefined || raw.trim().length === 0) {return ok(DEFAULT_WIDTH);}
  const parsed = Number(raw.trim());
  return Number.isInteger(parsed) ? ok(parsed) : err(`Expected integer width, got "${raw}"`);
}

export const UTIL_COMMANDS: readonly Command[] = [
  sel('explainCron', 'Explain cron expression', explainCron),
  sel('toggleBytes', 'Bytes <-> human size', toggleBytes),
  sel('togglePxRem', 'px <-> rem', (text) => togglePxRem(text)),
  sel('toBinary', 'Integer -> binary (0b)', (text) => convertBase(text, 'bin')),
  sel('toOctal', 'Integer -> octal (0o)', (text) => convertBase(text, 'oct')),
  sel('toDecimal', 'Integer -> decimal', (text) => convertBase(text, 'dec')),
  sel('toHex', 'Integer -> hex (0x)', (text) => convertBase(text, 'hex')),
  sel('toggleDuration', 'Duration <-> seconds', toggleDuration),
  define({
    id: 'reflowLines',
    title: 'Reflow / wrap lines…',
    scope: 'document',
    inputs: WIDTH_INPUTS,
    run: perText((text, ctx) => {
      const width = parseWidth(ctx.args['width']);
      return width.ok ? reflowLines(text, width.value) : width;
    }),
  }),
  define({
    id: 'affixLines',
    title: 'Add prefix/suffix to lines…',
    scope: 'line',
    inputs: AFFIX_INPUTS,
    run: perTextPure((text, ctx) => affixLines(text, ctx.args['prefix'] ?? '', ctx.args['suffix'] ?? '')),
  }),
];
