// Golden & unit tests for Phase 3 generators (`generate.*`), seeded for determinism.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { generateLorem } from '../../../src/core/extras/generate/fakeData';
import { GENERATE_COMMANDS } from '../../../src/core/extras/generate/commands';
import { generateNanoid, generateRandomString, generateUlid, generateUuidV7 } from '../../../src/core/extras/generate/ids';
import { createSeededRandom } from '../../../src/core/services/seededRandom';
import { createRunner, makeContext } from '../../helpers';

const GOLDEN_DIR = join(process.cwd(), 'test', 'golden', 'generate');
const FIXED_NOW_MS = 1_700_000_000_000;

const FIXED_SEED = 42;

function seededRun(id: string, count: number, args: Record<string, string> = {}): string[] {
  const ctx = makeContext({}, args);
  const seededCtx = {
    ...ctx,
    services: { ...ctx.services, random: createSeededRandom(FIXED_SEED), now: () => FIXED_NOW_MS },
  };
  const inputs = Array.from({ length: count }, () => '');
  return createRunner(GENERATE_COMMANDS, seededCtx)(id, inputs);
}

describe('generator golden outputs (seeded)', () => {
  it('produces deterministic seeded IDs matching ids.out golden file', () => {
    const lines = [
      ...seededRun('generate.uuidV4', 2),
      ...seededRun('generate.uuidV7', 2),
      ...seededRun('generate.ulid', 2),
      ...seededRun('generate.nanoid', 1),
      ...seededRun('generate.nanoid', 1, { length: '10' }),
      ...seededRun('generate.randomString', 1, { length: '12', charset: 'hex' }),
      ...seededRun('generate.randomString', 1, { length: '8', charset: 'XYZ9' }),
    ];
    const expected = readFileSync(join(GOLDEN_DIR, 'ids.out'), 'utf8').trimEnd().split('\n');
    expect(lines).toEqual(expected);
  });

  it('produces deterministic lorem & fake data matching fake.out golden file', () => {
    const blocks = [
      ...seededRun('generate.lorem', 1, { mode: 'words', count: '6' }),
      ...seededRun('generate.lorem', 1, { mode: 'sentences', count: '2' }),
      ...seededRun('generate.lorem', 1, { mode: 'paragraphs', count: '2' }),
      ...seededRun('generate.fakeName', 2),
      ...seededRun('generate.fakeEmail', 2),
      ...seededRun('generate.fakeAddress', 2),
    ];
    const expected = readFileSync(join(GOLDEN_DIR, 'fake.out'), 'utf8').trimEnd();
    expect(blocks.join('\n---\n')).toBe(expected);
  });
});

describe('generator invariants & error handling', () => {
  it('emits valid RFC 4122/9562 UUID nibbles, Crockford ULIDs, and distinct multi-cursor values', () => {
    const v4s = seededRun('generate.uuidV4', 5);
    expect(new Set(v4s).size).toBe(5);
    for (const id of v4s) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

    const v7Earlier = generateUuidV7(createSeededRandom(1), 1_700_000_000_000);
    const v7Later = generateUuidV7(createSeededRandom(1), 1_700_000_005_000);
    expect(v7Earlier).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(v7Later > v7Earlier).toBe(true);

    const ulidEarlier = generateUlid(createSeededRandom(1), 1_700_000_000_000);
    const ulidLater = generateUlid(createSeededRandom(1), 1_700_000_005_000);
    expect(ulidEarlier).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
    expect(ulidLater > ulidEarlier).toBe(true);
  });

  it('uses command default arguments and rejects invalid length/charset/mode/count without throwing', () => {
    expect(seededRun('generate.randomString', 1)[0]).toHaveLength(16);
    expect(generateRandomString(createSeededRandom(7)).ok).toBe(true);
    expect(generateNanoid(createSeededRandom(7)).ok).toBe(true);
    expect(generateLorem(createSeededRandom(7)).ok).toBe(true);
    expect(generateLorem(createSeededRandom(7), 'words', 0).ok).toBe(false);
    expect(seededRun('generate.lorem', 1)[0]).toMatch(/\./);
    expect(seededRun('generate.lorem', 1, { mode: 'words' })[0]?.split(' ').length).toBe(12);
    expect(seededRun('generate.lorem', 1, { mode: 'sentences', count: '1' })[0]).toMatch(/\./);
    expect(seededRun('generate.nanoid', 1, { length: '0' })[0]).toMatch(/^ERR:Length/);
    expect(seededRun('generate.nanoid', 1, { length: 'abc' })[0]).toMatch(/^ERR:Expected integer/);
    expect(seededRun('generate.randomString', 1, { length: 'bad' })[0]).toMatch(/^ERR:Expected integer/);
    expect(seededRun('generate.lorem', 1, { count: 'bad' })[0]).toMatch(/^ERR:Expected integer/);
    expect(seededRun('generate.randomString', 1, { length: '5', charset: '' })[0]).toMatch(/^ERR:Charset/);
    expect(seededRun('generate.lorem', 1, { mode: 'chapters', count: '1' })[0]).toMatch(/^ERR:Mode/);
    expect(seededRun('generate.lorem', 1, { mode: 'words', count: '999' })[0]).toMatch(/^ERR:Count/);
  });
});
