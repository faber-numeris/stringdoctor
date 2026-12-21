// Detects UUIDs (v1-v8), extracting version, variant, and embedded timestamps for v1 and v7.
// Example: v7 '018c2e65-...' -> shows version 7, RFC 4122 variant, UTC ISO and relative time.
import { err, ok, type Result } from '../result';
import { formatTimestampDetails } from './timeFormat';
import { type DecodedValue, type Detector, regexMatches } from './types';

const UUID_PATTERN = /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/giu;
const HEX_RADIX = 16;
const VERSION_INDEX = 14;
const GREGORIAN_EPOCH_TICKS = BigInt('122192928000000000'); // 100ns intervals from 1582-10-15 to 1970-01-01
const TICKS_PER_MILLISECOND = 10_000;
const TICKS_PER_MS = BigInt(TICKS_PER_MILLISECOND);
const MASK_LOW_12 = 0x0fff;
const UUID_V1 = 1;
const UUID_V7 = 7;
const TIME_LOW_END = 8;
const TIME_MID_END = 12;
const TIME_HI_END = 16;
const TIME_HI_DIGITS = 3;

function decodeV7Ms(hex: string): number {
  return Number.parseInt(hex.slice(0, TIME_MID_END), HEX_RADIX);
}

function decodeV1Ms(hex: string): number {
  const timeLow = hex.slice(0, TIME_LOW_END);
  const timeMid = hex.slice(TIME_LOW_END, TIME_MID_END);
  const timeHi = (Number.parseInt(hex.slice(TIME_MID_END, TIME_HI_END), HEX_RADIX) & MASK_LOW_12)
    .toString(HEX_RADIX)
    .padStart(TIME_HI_DIGITS, '0');
  const ticks = BigInt(`0x${timeHi}${timeMid}${timeLow}`);
  return Number((ticks - GREGORIAN_EPOCH_TICKS) / TICKS_PER_MS);
}

function decodeUuid(candidate: string, nowMs: number): Result<DecodedValue> {
  if (!UUID_PATTERN.test(candidate)) {
    UUID_PATTERN.lastIndex = 0;
    return err('Not a valid UUID');
  }
  UUID_PATTERN.lastIndex = 0;
  const version = Number.parseInt(candidate.charAt(VERSION_INDEX), HEX_RADIX);
  const compact = candidate.replaceAll('-', '');
  const timestampMs = version === UUID_V7 ? decodeV7Ms(compact) : version === UUID_V1 ? decodeV1Ms(compact) : undefined;
  const details = [
    `Version: ${String(version)} (RFC 4122)`,
    ...(timestampMs === undefined ? [] : formatTimestampDetails(timestampMs, nowMs)),
  ];
  const summary = timestampMs === undefined ? `UUID v${String(version)}` : `UUID v${String(version)} · ${new Date(timestampMs).toISOString()}`;
  const replacement = timestampMs === undefined ? candidate.toLowerCase() : new Date(timestampMs).toISOString();
  return ok({ detectorId: 'uuid', label: `UUID v${String(version)}`, summary, replacement, details });
}

export const uuidDetector: Detector = {
  id: 'uuid',
  match: (text) => (!text.includes('-') ? [] : regexMatches(text, UUID_PATTERN)),
  decode: decodeUuid,
};
