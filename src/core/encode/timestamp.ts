// ISO-8601 timestamp <-> epoch conversion with seconds/milliseconds auto-detection.
// Example: toggleTimestamp('1700000000', 'auto') -> '2023-11-14T22:13:20.000Z'; the reverse gives epoch millis.
// Edge cases: auto treats |n| < 1e11 as seconds (year 5138 in seconds, 1973 in millis); invalid dates -> err.
import { err, ok, type Result } from '../result';
import type { TimestampUnit } from '../settings';

const SECONDS_TO_MILLIS = 1000;
const AUTO_SECONDS_LIMIT = 100_000_000_000; // above this a number is far more plausibly millis
const EPOCH_PATTERN = /^-?\d+$/u;

function epochToMillis(epoch: number, unit: TimestampUnit): number {
  const isSeconds = unit === 'seconds' || (unit === 'auto' && Math.abs(epoch) < AUTO_SECONDS_LIMIT);
  return isSeconds ? epoch * SECONDS_TO_MILLIS : epoch;
}

function epochToIso(text: string, unit: TimestampUnit): Result<string> {
  const date = new Date(epochToMillis(Number(text), unit));
  return Number.isNaN(date.getTime()) ? err(`Epoch out of range: ${text}`) : ok(date.toISOString());
}

function isoToEpoch(text: string, unit: TimestampUnit): Result<string> {
  const millis = Date.parse(text);
  if (Number.isNaN(millis)) {return err(`Not a timestamp: ${text}`);}
  return ok(String(unit === 'seconds' ? Math.floor(millis / SECONDS_TO_MILLIS) : millis));
}

export function toggleTimestamp(text: string, unit: TimestampUnit): Result<string> {
  const trimmed = text.trim();
  return EPOCH_PATTERN.test(trimmed) ? epochToIso(trimmed, unit) : isoToEpoch(trimmed, unit);
}
