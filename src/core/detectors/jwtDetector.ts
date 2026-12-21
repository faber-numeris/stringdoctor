// Offline JWT decoder: parses Base64URL header & payload and checks expiry locally (no network calls).
// Example: 'eyJ... .eyJ... .sig' -> header/payload JSON + expiry status + offline security reminder.
import { decodeBase64 } from '../encode/codecs';
import { err, ok, type Result } from '../result';
import { formatRelativeTime } from './timeFormat';
import { type DecodedValue, type Detector, regexMatches } from './types';

const JWT_PATTERN = /\b[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]*\b/gu;
const SEGMENT_COUNT = 3;
const MS_PER_SECOND = 1000;
const JSON_INDENT = 2;
const OFFLINE_WARNING = 'Decoded offline. Never paste production tokens into online tools.';

function decodeJsonSegment(segment: string): Record<string, unknown> | undefined {
  const raw = decodeBase64(segment);
  if (!raw.ok) {return undefined;}
  try {
    const parsed: unknown = JSON.parse(raw.value);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}

function claimLines(payload: Record<string, unknown>, nowMs: number): string[] {
  const details: string[] = [];
  if (typeof payload['exp'] === 'number') {
    const expMs = payload['exp'] * MS_PER_SECOND;
    const status = expMs < nowMs ? 'Expired' : 'Expires';
    details.push(`${status}: ${new Date(expMs).toISOString()} (${formatRelativeTime(expMs, nowMs)})`);
  }
  if (typeof payload['iat'] === 'number') {
    details.push(`Issued: ${new Date(payload['iat'] * MS_PER_SECOND).toISOString()}`);
  }
  if (typeof payload['sub'] === 'string') {details.push(`Subject: ${payload['sub']}`);}
  return details;
}

function decodeJwt(candidate: string, nowMs: number): Result<DecodedValue> {
  const parts = candidate.split('.');
  if (parts.length !== SEGMENT_COUNT) {return err('JWT must have 3 segments');}
  const [headerSeg = '', payloadSeg = ''] = parts;
  const header = decodeJsonSegment(headerSeg);
  const payload = decodeJsonSegment(payloadSeg);
  if (header === undefined || payload === undefined || typeof header['alg'] !== 'string') {
    return err('Not a valid JWT');
  }
  const prettyPayload = JSON.stringify(payload, null, JSON_INDENT);
  return ok({
    detectorId: 'jwt',
    label: `JWT (${header['alg']})`,
    summary: `alg=${header['alg']}`,
    replacement: prettyPayload,
    details: [
      `Header: ${JSON.stringify(header)}`,
      ...claimLines(payload, nowMs),
      `Payload: ${JSON.stringify(payload)}`,
    ],
    warning: OFFLINE_WARNING,
  });
}

export const jwtDetector: Detector = {
  id: 'jwt',
  match: (text) => (!text.includes('.') ? [] : regexMatches(text, JWT_PATTERN)),
  decode: decodeJwt,
};
