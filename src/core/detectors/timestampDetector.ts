// Detects plausible epoch seconds (10 digits) and milliseconds (13 digits) between 2000 and 2100.
// Example: '1700000000' -> UTC 2023-11-14T22:13:20.000Z, local time, relative offset.
import { err, ok, type Result } from '../result';
import { formatTimestampDetails } from './timeFormat';
import { type Detector, regexMatches } from './types';

const EPOCH_PATTERN = /(?<![\p{L}\p{N}.])\d{10}(?:\d{3})?(?![\p{L}\p{N}.])/gu;
const MILLIS_LENGTH = 13;
const MS_PER_SECOND = 1000;
const MIN_PLAUSIBLE_YEAR = 2000;
const MAX_PLAUSIBLE_YEAR = 2100;
const MIN_MS = Date.UTC(MIN_PLAUSIBLE_YEAR, 0, 1);
const MAX_MS = Date.UTC(MAX_PLAUSIBLE_YEAR, 0, 1);

function toMillis(candidate: string): number | undefined {
  if (!/^\d{10}(?:\d{3})?$/u.test(candidate)) {return undefined;}
  const raw = Number(candidate);
  const millis = candidate.length === MILLIS_LENGTH ? raw : raw * MS_PER_SECOND;
  return millis >= MIN_MS && millis <= MAX_MS ? millis : undefined;
}

function decodeTimestamp(candidate: string, nowMs: number): Result<{
  readonly detectorId: 'timestamp';
  readonly label: string;
  readonly summary: string;
  readonly replacement: string;
  readonly details: readonly string[];
}> {
  const millis = toMillis(candidate);
  if (millis === undefined) {return err('Timestamp outside plausible 2000-2100 range');}
  const iso = new Date(millis).toISOString();
  const unit = candidate.length === MILLIS_LENGTH ? 'milliseconds' : 'seconds';
  return ok({
    detectorId: 'timestamp',
    label: `Epoch (${unit})`,
    summary: iso,
    replacement: iso,
    details: formatTimestampDetails(millis, nowMs),
  });
}

export const timestampDetector: Detector = {
  id: 'timestamp',
  match: (text) => regexMatches(text, EPOCH_PATTERN),
  decode: decodeTimestamp,
};
