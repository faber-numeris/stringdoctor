// Detects Base64, URL-encoded, and hex byte strings with strict printable-UTF-8 guards.
// Example: 'aGVsbG8gd29ybGQ=' -> 'hello world'; 'a%20b' -> 'a b'; '0x6869' -> 'hi'.
// Edge cases: plain words like 'function' are rejected so hover does not spam normal identifiers.
import { decodeBase64, decodeHex, decodeUrl } from '../encode/codecs';
import { err, ok, type Result } from '../result';
import { type DecodedValue, type Detector, regexMatches } from './types';

const BASE64_PATTERN = /(?<![A-Za-z0-9+/_-])[A-Za-z0-9+/_-]{8,}={0,2}(?![A-Za-z0-9+/_=-])/gu;
const URL_PATTERN = /[A-Za-z0-9\-._~%!$'()*+,;:@/]*%[0-9A-Fa-f]{2}[A-Za-z0-9\-._~%!$'()*+,;:@/]*/gu;
const HEX_PATTERN = /(?:0x[0-9a-fA-F]{4,}|(?:[0-9a-fA-F]{2}\s+){1,}[0-9a-fA-F]{2}|\b[0-9a-fA-F]{8,}\b)/gu;

const MIN_BASE64_LENGTH = 8;
const BASE64_MOD = 4;
const MIN_DECODED_BYTES = 4;
const PRINTABLE_ASCII_START = 0x20;
const DEL_CHAR = 0x7f;

function isPrintableChar(char: string): boolean {
  if (char === '\t' || char === '\n' || char === '\r') {return true;}
  const code = char.codePointAt(0) ?? 0;
  return code >= PRINTABLE_ASCII_START && code !== DEL_CHAR;
}

function isPrintableText(text: string): boolean {
  if (text.length === 0 || text.includes('\uFFFD')) {return false;}
  return Array.from(text).every(isPrintableChar);
}

function hasBase64Signal(token: string, decoded: string): boolean {
  if (/[+/=_-]|\d/u.test(token)) {return true;}
  return /[\s\p{P}\d]/u.test(decoded);
}

const TAB_CODE = 9;
const LF_CODE = 10;
const CR_CODE = 13;

function isPlausibleBase64Prefix(token: string): boolean {
  try {
    const sample = atob(token.slice(0, MIN_BASE64_LENGTH).replaceAll('-', '+').replaceAll('_', '/'));
    return Array.from(sample).every((ch) => {
      const code = ch.charCodeAt(0);
      return code >= PRINTABLE_ASCII_START || code === TAB_CODE || code === LF_CODE || code === CR_CODE;
    });
  } catch {
    return false;
  }
}

function decodeBase64Token(candidate: string): Result<DecodedValue> {
  if (candidate.length < MIN_BASE64_LENGTH || candidate.length % BASE64_MOD === 1) {return err('Not valid Base64');}
  if (!isPlausibleBase64Prefix(candidate)) {return err('Decoded Base64 prefix is not printable');}
  const decoded = decodeBase64(candidate);
  if (!decoded.ok) {return decoded;}
  if (decoded.value.length < MIN_DECODED_BYTES || !isPrintableText(decoded.value) || !hasBase64Signal(candidate, decoded.value)) {
    return err('Decoded Base64 is not plausible printable text');
  }
  return ok({
    detectorId: 'base64',
    label: 'Base64',
    summary: decoded.value,
    replacement: decoded.value,
    details: [`Decoded (${String(decoded.value.length)} chars): ${decoded.value}`],
  });
}

function decodeUrlToken(candidate: string): Result<DecodedValue> {
  const decoded = decodeUrl(candidate);
  if (!decoded.ok || decoded.value === candidate) {return err('Not URL-encoded text');}
  return ok({
    detectorId: 'url',
    label: 'URL-encoded',
    summary: decoded.value,
    replacement: decoded.value,
    details: [`Decoded: ${decoded.value}`],
  });
}

function decodeHexToken(candidate: string): Result<DecodedValue> {
  const decoded = decodeHex(candidate);
  if (!decoded.ok || !isPrintableText(decoded.value)) {return err('Not printable hex bytes');}
  return ok({
    detectorId: 'hex',
    label: 'Hex bytes',
    summary: decoded.value,
    replacement: decoded.value,
    details: [`UTF-8: ${decoded.value}`],
  });
}

export const base64Detector: Detector = {
  id: 'base64',
  match: (text) => (text.length < MIN_BASE64_LENGTH ? [] : regexMatches(text, BASE64_PATTERN)),
  decode: (candidate) => decodeBase64Token(candidate),
};

export const urlDetector: Detector = {
  id: 'url',
  match: (text) => (!text.includes('%') ? [] : regexMatches(text, URL_PATTERN)),
  decode: (candidate) => decodeUrlToken(candidate),
};

export const hexDetector: Detector = {
  id: 'hex',
  match: (text) => (!/[0-9a-fA-F]{4}/u.test(text) ? [] : regexMatches(text, HEX_PATTERN)),
  decode: (candidate) => decodeHexToken(candidate),
};
