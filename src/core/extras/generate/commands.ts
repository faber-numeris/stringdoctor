// Command table for Phase 3 generators (`generate.*`), emitting one distinct value per caret.
// Example: running `generate.uuidV4` over 3 carets produces 3 distinct UUID v4 strings.
import { type Command, type InputSpec, perText, perTextPure, type RunContext } from '../../command';
import { err, ok, type Result } from '../../result';
import { generateFakeAddress, generateFakeEmail, generateFakeName, generateLorem, type LoremMode } from './fakeData';
import { generateNanoid, generateRandomString, generateUlid, generateUuidV4, generateUuidV7 } from './ids';

const DEFAULT_RANDOM_LENGTH = 16;
const DEFAULT_NANOID_LENGTH = 21;
const DEFAULT_LOREM_WORDS = 12;
const DEFAULT_LOREM_UNITS = 3;

const RANDOM_INPUTS: readonly InputSpec[] = [
  { name: 'length', prompt: 'String length (1-1024)', kind: 'number', defaultValue: '16' },
  { name: 'charset', prompt: 'Charset preset (alphanumeric, alpha, numeric, hex, symbols) or custom characters', kind: 'text', defaultValue: 'alphanumeric' },
];

const LOREM_INPUTS: readonly InputSpec[] = [
  { name: 'mode', prompt: 'Unit (words, sentences, paragraphs)', kind: 'text', defaultValue: 'sentences' },
  { name: 'count', prompt: 'How many units (1-200)', kind: 'number', defaultValue: '3' },
];

type Spec = Omit<Command, 'group' | 'scope'>;

function define(spec: Spec): Command {
  return { ...spec, id: `generate.${spec.id}`, group: 'generate', scope: 'cursor' };
}

function parseIntArg(raw: string | undefined, fallback: number): Result<number> {
  if (raw === undefined || raw.trim().length === 0) {return ok(fallback);}
  const parsed = Number(raw.trim());
  return Number.isInteger(parsed) ? ok(parsed) : err(`Expected integer, got "${raw}"`);
}

function parseLoremMode(raw: string | undefined): Result<LoremMode> {
  const normalized = (raw ?? 'sentences').trim().toLowerCase();
  if (normalized === 'words' || normalized === 'sentences' || normalized === 'paragraphs') {return ok(normalized);}
  return err('Mode must be words, sentences, or paragraphs');
}

function runRandomString(ctx: RunContext): Result<string> {
  const length = parseIntArg(ctx.args['length'], DEFAULT_RANDOM_LENGTH);
  if (!length.ok) {return length;}
  const charset = ctx.args['charset'];
  return generateRandomString(ctx.services.random, charset === undefined ? { length: length.value } : { length: length.value, charset });
}

function runLorem(ctx: RunContext): Result<string> {
  const mode = parseLoremMode(ctx.args['mode']);
  if (!mode.ok) {return mode;}
  const defaultCount = mode.value === 'words' ? DEFAULT_LOREM_WORDS : DEFAULT_LOREM_UNITS;
  const count = parseIntArg(ctx.args['count'], defaultCount);
  if (!count.ok) {return count;}
  return generateLorem(ctx.services.random, mode.value, count.value);
}

export const GENERATE_COMMANDS: readonly Command[] = [
  define({ id: 'uuidV4', title: 'Generate UUID v4', run: perTextPure((_, ctx) => generateUuidV4(ctx.services.random)) }),
  define({ id: 'uuidV7', title: 'Generate UUID v7', run: perTextPure((_, ctx) => generateUuidV7(ctx.services.random, ctx.services.now())) }),
  define({ id: 'ulid', title: 'Generate ULID', run: perTextPure((_, ctx) => generateUlid(ctx.services.random, ctx.services.now())) }),
  define({
    id: 'nanoid',
    title: 'Generate NanoID',
    run: perText((_, ctx) => {
      const length = parseIntArg(ctx.args['length'], DEFAULT_NANOID_LENGTH);
      return length.ok ? generateNanoid(ctx.services.random, length.value) : length;
    }),
  }),
  define({ id: 'randomString', title: 'Generate random string…', inputs: RANDOM_INPUTS, run: perText((_, ctx) => runRandomString(ctx)) }),
  define({ id: 'lorem', title: 'Generate Lorem Ipsum…', inputs: LOREM_INPUTS, run: perText((_, ctx) => runLorem(ctx)) }),
  define({ id: 'fakeName', title: 'Generate fake name', run: perTextPure((_, ctx) => generateFakeName(ctx.services.random)) }),
  define({ id: 'fakeEmail', title: 'Generate fake email', run: perTextPure((_, ctx) => generateFakeEmail(ctx.services.random)) }),
  define({ id: 'fakeAddress', title: 'Generate fake address', run: perTextPure((_, ctx) => generateFakeAddress(ctx.services.random)) }),
];
