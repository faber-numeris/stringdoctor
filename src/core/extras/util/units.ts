// Unit & radix converters: bytes <-> human size, px <-> rem, bin/oct/dec/hex, duration <-> seconds.
// Example: toggleBytes('1536') -> ok('1.5 KB'); toggleDuration('1h30m') -> ok('5400s').
// Edge cases: convertBase uses BigInt for arbitrary precision and preserves minus signs.
import { err, ok, type Result } from '../../result';

export type NumberBase = 'bin' | 'oct' | 'dec' | 'hex';

const KIB = 1024;
const DEFAULT_ROOT_PX = 16;
const DECIMAL_BASE = 10;
const DECIMAL_PLACES = 4;
const ROUND_FACTOR = DECIMAL_BASE ** DECIMAL_PLACES;
const BIG_ZERO = 0n;
const BIG_ONE = 1n;
const BIG_MINUS_ONE = -1n;
const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const SECONDS_PER_DAY = 86400;

const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'] as const;
const BYTE_UNIT_POWERS: Readonly<Record<string, number>> = {
  b: 0,
  kb: 1,
  kib: 1,
  mb: 2,
  mib: 2,
  gb: 3,
  gib: 3,
  tb: 4,
  tib: 4,
  pb: 5,
  pib: 5,
};

const BASE_INFO: Readonly<Record<NumberBase, { readonly radix: number; readonly prefix: string }>> = {
  bin: { radix: 2, prefix: '0b' },
  oct: { radix: 8, prefix: '0o' },
  dec: { radix: 10, prefix: '' },
  hex: { radix: 16, prefix: '0x' },
};

const DURATION_UNITS: Readonly<Record<string, number>> = {
  d: SECONDS_PER_DAY,
  h: SECONDS_PER_HOUR,
  m: SECONDS_PER_MINUTE,
  s: 1,
  ms: 1 / MS_PER_SECOND,
};

function trimNumber(value: number): string {
  return String(Math.round(value * ROUND_FACTOR) / ROUND_FACTOR);
}

function formatBytesHuman(bytes: number): string {
  let value = bytes;
  let unitIndex = 0;
  while (value >= KIB && unitIndex < BYTE_UNITS.length - 1) {
    value /= KIB;
    unitIndex += 1;
  }
  return `${trimNumber(value)} ${BYTE_UNITS[unitIndex] ?? 'B'}`;
}

export function toggleBytes(text: string): Result<string> {
  const trimmed = text.trim();
  if (/^\d+$/.test(trimmed)) {return ok(formatBytesHuman(Number(trimmed)));}
  const match = /^(\d+(?:\.\d+)?)\s*([a-zA-Z]+)$/.exec(trimmed);
  if (match === null) {return err('Expected integer byte count or size like "1.5 MB"');}
  const power = BYTE_UNIT_POWERS[(match[2] ?? '').toLowerCase()];
  if (power === undefined) {return err(`Unknown byte unit "${match[2] ?? ''}"`);}
  return ok(String(Math.round(Number(match[1]) * KIB ** power)));
}

export function togglePxRem(text: string, rootPx = DEFAULT_ROOT_PX): Result<string> {
  if (!Number.isFinite(rootPx) || rootPx <= 0) {return err('Root font size must be positive');}
  const match = /^(-?\d+(?:\.\d+)?)\s*(px|rem)$/i.exec(text.trim());
  if (match === null) {return err('Expected length with px or rem unit (e.g. "16px", "1.5rem")');}
  const amount = Number(match[1]);
  const unit = (match[2] ?? '').toLowerCase();
  if (unit === 'px') {return ok(`${trimNumber(amount / rootPx)}rem`);}
  return ok(`${trimNumber(amount * rootPx)}px`);
}

function parseBigIntLiteral(trimmed: string): bigint | undefined {
  const match = /^([+-]?)(0[bB][01]+|0[oO][0-7]+|0[xX][0-9a-fA-F]+|\d+)$/.exec(trimmed);
  if (match === null) {return undefined;}
  const sign = match[1] === '-' ? BIG_MINUS_ONE : BIG_ONE;
  return sign * BigInt(match[2] ?? '0');
}

export function convertBase(text: string, targetBase: NumberBase): Result<string> {
  const parsed = parseBigIntLiteral(text.trim());
  if (parsed === undefined) {return err('Expected integer (decimal, 0b..., 0o..., or 0x...)');}
  const spec = BASE_INFO[targetBase];
  const prefix = parsed < BIG_ZERO ? `-${spec.prefix}` : spec.prefix;
  const magnitude = parsed < BIG_ZERO ? -parsed : parsed;
  return ok(`${prefix}${magnitude.toString(spec.radix)}`);
}

function formatDurationParts(totalSeconds: number): string {
  if (totalSeconds === 0) {return '0s';}
  if (totalSeconds < 1) {return `${trimNumber(totalSeconds * MS_PER_SECOND)}ms`;}
  let remaining = Math.round(totalSeconds);
  const units = [
    ['d', SECONDS_PER_DAY],
    ['h', SECONDS_PER_HOUR],
    ['m', SECONDS_PER_MINUTE],
    ['s', 1],
  ] as const;
  const parts: string[] = [];
  for (const [label, factor] of units) {
    const qty = Math.floor(remaining / factor);
    if (qty > 0) {
      parts.push(`${String(qty)}${label}`);
      remaining -= qty * factor;
    }
  }
  return parts.join('');
}

function parseCompoundDuration(text: string): number | undefined {
  const tokenRe = /(\d+(?:\.\d+)?)\s*(ms|[dhms])/gi;
  let total = 0;
  let matchedChars = 0;
  for (const match of text.matchAll(tokenRe)) {
    matchedChars += match[0].length;
    const factor = DURATION_UNITS[(match[2] ?? '').toLowerCase()];
    if (factor === undefined) {return undefined;}
    total += Number(match[1]) * factor;
  }
  const stripped = text.replace(/\s+/g, '');
  return matchedChars === stripped.length && matchedChars > 0 ? total : undefined;
}

export function toggleDuration(text: string): Result<string> {
  const trimmed = text.trim();
  const plainMatch = /^(\d+(?:\.\d+)?)s?$/i.exec(trimmed);
  if (plainMatch !== null) {return ok(formatDurationParts(Number(plainMatch[1])));}
  const totalSeconds = parseCompoundDuration(trimmed);
  if (totalSeconds === undefined) {return err('Expected duration like "1h30m" or seconds like "5400s"');}
  return ok(`${trimNumber(totalSeconds)}s`);
}
