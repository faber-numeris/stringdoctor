// Pure, deterministic-capable ID generators using an injected RandomSource and clock.
// Example: generateUuidV7(random, 1700000000000) yields an RFC 9562 time-ordered UUID.
// Edge cases: handles 48-bit timestamps safely without 32-bit bitwise truncation.
import { err, ok, type Result } from '../../result';
import type { RandomSource } from '../../services/services';

const UUID_BYTE_COUNT = 16;
const BYTE_MODULO = 256;
const HEX_PAD_WIDTH = 2;
const HEX_RADIX = 16;
const LOW_NIBBLE_MASK = 0x0f;
const VARIANT_MASK = 0x3f;
const VARIANT_BITS = 0x80;
const UUID_V4_VERSION_BITS = 0x40;
const UUID_V7_VERSION_BITS = 0x70;
const TIMESTAMP_BYTE_COUNT = 6;
const VERSION_BYTE_INDEX = 6;
const VARIANT_BYTE_INDEX = 8;
const UUID_G1_END = 4;
const UUID_G2_END = 6;
const UUID_G3_END = 8;
const UUID_G4_END = 10;
const UUID_GROUP_ENDS = [UUID_G1_END, UUID_G2_END, UUID_G3_END, UUID_G4_END] as const;

const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CROCKFORD_RADIX = 32;
const ULID_TIME_CHARS = 10;
const ULID_RANDOM_CHARS = 16;

const NANOID_ALPHABET = '_-0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DEFAULT_NANOID_LENGTH = 21;
const DEFAULT_RANDOM_LENGTH = 16;
const MAX_GENERATED_LENGTH = 1024;

const CHARSET_PRESETS: Readonly<Record<string, string>> = {
  alphanumeric: '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
  alpha: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  numeric: '0123456789',
  hex: '0123456789abcdef',
  symbols: '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$%^&*()-_=+',
};

export interface RandomStringOptions {
  readonly length?: number;
  readonly charset?: string;
}

function randomByte(random: RandomSource): number {
  return Math.floor(random.nextFloat() * BYTE_MODULO) % BYTE_MODULO;
}

function randomBytes(random: RandomSource, count: number): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < count; i += 1) bytes.push(randomByte(random));
  return bytes;
}

function formatUuidBytes(bytes: readonly number[]): string {
  const hex = bytes.map((byte) => byte.toString(HEX_RADIX).padStart(HEX_PAD_WIDTH, '0'));
  const groups: string[] = [];
  let start = 0;
  for (const end of UUID_GROUP_ENDS) {
    groups.push(hex.slice(start, end).join(''));
    start = end;
  }
  groups.push(hex.slice(start).join(''));
  return groups.join('-');
}

function writeTimestampBytes(bytes: number[], nowMs: number): void {
  let remaining = Math.max(0, Math.floor(nowMs));
  for (let index = TIMESTAMP_BYTE_COUNT - 1; index >= 0; index -= 1) {
    bytes[index] = remaining % BYTE_MODULO;
    remaining = Math.floor(remaining / BYTE_MODULO);
  }
}

export function generateUuidV4(random: RandomSource): string {
  const bytes = randomBytes(random, UUID_BYTE_COUNT);
  const versionByte = bytes[VERSION_BYTE_INDEX] ?? 0;
  const variantByte = bytes[VARIANT_BYTE_INDEX] ?? 0;
  bytes[VERSION_BYTE_INDEX] = (versionByte & LOW_NIBBLE_MASK) | UUID_V4_VERSION_BITS;
  bytes[VARIANT_BYTE_INDEX] = (variantByte & VARIANT_MASK) | VARIANT_BITS;
  return formatUuidBytes(bytes);
}

export function generateUuidV7(random: RandomSource, nowMs: number): string {
  const bytes = randomBytes(random, UUID_BYTE_COUNT);
  writeTimestampBytes(bytes, nowMs);
  const versionByte = bytes[VERSION_BYTE_INDEX] ?? 0;
  const variantByte = bytes[VARIANT_BYTE_INDEX] ?? 0;
  bytes[VERSION_BYTE_INDEX] = (versionByte & LOW_NIBBLE_MASK) | UUID_V7_VERSION_BITS;
  bytes[VARIANT_BYTE_INDEX] = (variantByte & VARIANT_MASK) | VARIANT_BITS;
  return formatUuidBytes(bytes);
}

export function generateUlid(random: RandomSource, nowMs: number): string {
  let remaining = Math.max(0, Math.floor(nowMs));
  const timeChars = new Array<string>(ULID_TIME_CHARS);
  for (let index = ULID_TIME_CHARS - 1; index >= 0; index -= 1) {
    timeChars[index] = CROCKFORD_ALPHABET[remaining % CROCKFORD_RADIX] ?? '0';
    remaining = Math.floor(remaining / CROCKFORD_RADIX);
  }
  const randomChars: string[] = [];
  for (let i = 0; i < ULID_RANDOM_CHARS; i += 1) {
    const pick = Math.floor(random.nextFloat() * CROCKFORD_RADIX) % CROCKFORD_RADIX;
    randomChars.push(CROCKFORD_ALPHABET[pick] ?? '0');
  }
  return `${timeChars.join('')}${randomChars.join('')}`;
}

function sampleFromAlphabet(random: RandomSource, alphabet: string, length: number): Result<string> {
  if (!Number.isInteger(length) || length < 1 || length > MAX_GENERATED_LENGTH) {
    return err(`Length must be an integer between 1 and ${String(MAX_GENERATED_LENGTH)}`);
  }
  if (alphabet.length === 0) return err('Charset cannot be empty');
  const out: string[] = [];
  for (let i = 0; i < length; i += 1) {
    const index = Math.floor(random.nextFloat() * alphabet.length) % alphabet.length;
    out.push(alphabet[index] ?? alphabet[0] ?? '');
  }
  return ok(out.join(''));
}

export function generateNanoid(random: RandomSource, length = DEFAULT_NANOID_LENGTH): Result<string> {
  return sampleFromAlphabet(random, NANOID_ALPHABET, length);
}

export function generateRandomString(random: RandomSource, options: RandomStringOptions = {}): Result<string> {
  const length = options.length ?? DEFAULT_RANDOM_LENGTH;
  const rawCharset = options.charset?.trim() ?? 'alphanumeric';
  const alphabet = CHARSET_PRESETS[rawCharset] ?? options.charset ?? '';
  return sampleFromAlphabet(random, alphabet, length);
}
