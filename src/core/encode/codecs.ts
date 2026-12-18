// Pure text codecs: URL, Base64 (UTF-8 safe, URL-safe variant) and hex.
// Example: encodeBase64('héllo') -> 'aMOpbGxv'; decodeHex('0x68 65') -> ok('he').
// Edge cases: Base64 tolerates whitespace, missing padding and the URL-safe alphabet; invalid input -> err.
import { err, ok, type Result } from '../result';

const BASE64_CHUNK_SIZE = 0x8000; // keeps String.fromCharCode argument lists small
const HEX_RADIX = 16;
const BYTE_HEX_DIGITS = 2;
const BASE64_BLOCK = 4;
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

export function encodeUrl(text: string): string {
  return encodeURIComponent(text);
}

export function encodeUrlForm(text: string): string {
  return encodeURIComponent(text).replaceAll('%20', '+');
}

export function decodeUrl(text: string): Result<string> {
  try {
    return ok(decodeURIComponent(text));
  } catch {
    return err('Invalid percent-encoding');
  }
}

export function decodeUrlForm(text: string): Result<string> {
  return decodeUrl(text.replaceAll('+', ' '));
}

function bytesToBinaryString(bytes: Uint8Array): string {
  const chunks: string[] = [];
  for (let start = 0; start < bytes.length; start += BASE64_CHUNK_SIZE) {
    chunks.push(String.fromCharCode(...bytes.subarray(start, start + BASE64_CHUNK_SIZE)));
  }
  return chunks.join('');
}

export function encodeBase64(text: string): string {
  return btoa(bytesToBinaryString(encoder.encode(text)));
}

export function encodeBase64UrlSafe(text: string): string {
  return encodeBase64(text).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '');
}

function normalizeBase64(text: string): string {
  const standard = text.replace(/\s+/gu, '').replaceAll('-', '+').replaceAll('_', '/').replace(/=+$/u, '');
  return standard.padEnd(Math.ceil(standard.length / BASE64_BLOCK) * BASE64_BLOCK, '=');
}

export function decodeBase64(text: string): Result<string> {
  try {
    const binary = atob(normalizeBase64(text));
    return decodeUtf8(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
  } catch {
    return err('Invalid Base64');
  }
}

export function decodeUtf8(bytes: Uint8Array): Result<string> {
  try {
    return ok(decoder.decode(bytes));
  } catch {
    return err('Bytes are not valid UTF-8');
  }
}

export function encodeHex(text: string): string {
  const bytes = Array.from(encoder.encode(text));
  return bytes.map((byte) => byte.toString(HEX_RADIX).padStart(BYTE_HEX_DIGITS, '0')).join('');
}

export function decodeHex(text: string): Result<string> {
  const digits = text.replace(/0x|[\s,]/giu, '');
  if (!/^[0-9a-f]*$/iu.test(digits) || digits.length % BYTE_HEX_DIGITS !== 0) return err('Invalid hex string');
  const pairs = digits.match(/../gu) ?? [];
  return decodeUtf8(Uint8Array.from(pairs, (pair) => Number.parseInt(pair, HEX_RADIX)));
}
