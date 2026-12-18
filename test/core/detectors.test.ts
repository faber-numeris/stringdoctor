import { describe, expect, it } from 'vitest';
import { detectAtOffset, detectValues, MAX_CANDIDATE_LENGTH } from '../../src/core/detectors/registry';

const NOW = Date.UTC(2026, 11, 18, 12, 0, 0);

function toBase64Url(obj: unknown): string {
  return Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
}

describe('value detectors', () => {
  it('detects epoch seconds and millis in 2000-2100 and ignores out-of-range numbers', () => {
    const sec = detectAtOffset('ts = 1700000000', 7, { nowMs: NOW });
    expect(sec?.decoded.label).toBe('Epoch (seconds)');
    expect(sec?.decoded.replacement).toBe('2023-11-14T22:13:20.000Z');
    expect(sec?.decoded.details.some((line) => line.includes('ago'))).toBe(true);

    const ms = detectAtOffset('ms = 1797602400000', 6, { nowMs: NOW });
    expect(ms?.decoded.label).toBe('Epoch (milliseconds)');
    expect(ms?.decoded.details.some((line) => line.includes('in '))).toBe(true);

    const justNow = detectAtOffset(`ts = ${String(Math.floor(NOW / 1000))}`, 6, { nowMs: NOW });
    expect(justNow?.decoded.details.some((line) => line.includes('just now'))).toBe(true);

    expect(detectValues('id = 12345678901234567890 and 0000000001', { nowMs: NOW })).toEqual([]);
  });

  it('detects Base64 strings without false positives on normal identifiers', () => {
    const hit = detectAtOffset('token = "aGVsbG8gd29ybGQ="', 12, { nowMs: NOW });
    expect(hit?.decoded.detectorId).toBe('base64');
    expect(hit?.decoded.replacement).toBe('hello world');

    expect(detectValues('const functionName = "camelCaseWord";', { nowMs: NOW })).toEqual([]);
    expect(detectValues('bad = "AAAAAQIDBA=="', { nowMs: NOW })).toEqual([]);
  });

  it('detects URL-encoded strings and hex bytes', () => {
    const urlHit = detectAtOffset('q=hello%20world%21', 5, { nowMs: NOW });
    expect(urlHit?.decoded.detectorId).toBe('url');
    expect(urlHit?.decoded.replacement).toBe('hello world!');
    expect(detectValues('bad=%E0%A4%A', { nowMs: NOW })).toEqual([]);

    const hexHit = detectAtOffset('bytes = 0x68656c6c6f', 12, { nowMs: NOW });
    expect(hexHit?.decoded.detectorId).toBe('hex');
    expect(hexHit?.decoded.replacement).toBe('hello');
    expect(detectValues('0x00010203', { nowMs: NOW })).toEqual([]);
  });

  it('detects hex, rgb, and hsl colors and converts between them', () => {
    const hex = detectAtOffset('color: #ff8000;', 9, { nowMs: NOW });
    expect(hex?.decoded.detectorId).toBe('color');
    expect(hex?.decoded.replacement).toBe('rgb(255, 128, 0)');

    const rgb = detectAtOffset('rgb(255, 128, 0)', 2, { nowMs: NOW });
    expect(rgb?.decoded.replacement).toBe('hsl(30, 100%, 50%)');

    const hsl = detectAtOffset('hsl(30, 100%, 50%)', 2, { nowMs: NOW });
    expect(hsl?.decoded.replacement).toBe('#ff8000');

    const variants = detectValues('#0f0 #0000ff #808080 rgba(10, 20, 30, 0.5) hsla(240, 100%, 25%, 0.5) #11223380', { nowMs: NOW });
    expect(variants).toHaveLength(6);
    expect(detectValues('rgb(300, 0, 0) hsl(400, 50%, 50%)', { nowMs: NOW })).toEqual([]);
  });

  it('decodes JWT offline with expiry and security warning', () => {
    const expFuture = Math.floor((NOW + 7_200_000) / 1000);
    const token = `${toBase64Url({ alg: 'HS256', typ: 'JWT' })}.${toBase64Url({ sub: 'u1', iat: 1700000000, exp: expFuture })}.sig`;
    const hit = detectAtOffset(token, 5, { nowMs: NOW });
    expect(hit?.decoded.label).toBe('JWT (HS256)');
    expect(hit?.decoded.warning).toMatch(/Never paste production tokens/);
    expect(hit?.decoded.details.some((line) => line.startsWith('Expires:'))).toBe(true);
    expect(hit?.decoded.details.some((line) => line.includes('Subject: u1'))).toBe(true);

    const expired = `${toBase64Url({ alg: 'HS256' })}.${toBase64Url({ exp: Math.floor((NOW - 86_400_000) / 1000) })}.sig`;
    expect(detectAtOffset(expired, 2, { nowMs: NOW })?.decoded.details.some((line) => line.startsWith('Expired:'))).toBe(true);
    expect(detectValues('notajwt.notajwt.sig', { nowMs: NOW })).toEqual([]);
  });

  it('detects UUIDs including v1 and v7 timestamps', () => {
    const v4 = detectAtOffset('550e8400-e29b-41d4-a716-446655440000', 4, { nowMs: NOW });
    expect(v4?.decoded.label).toBe('UUID v4');

    const v7 = detectAtOffset('018c2e65-7e10-7000-8000-000000000000', 4, { nowMs: NOW });
    expect(v7?.decoded.label).toBe('UUID v7');
    expect(v7?.decoded.replacement).toMatch(/^2023-12-/);

    const v1 = detectAtOffset('6ba7b810-9dad-11d1-80b4-00c04fd430c8', 4, { nowMs: NOW });
    expect(v1?.decoded.label).toBe('UUID v1');
    expect(v1?.decoded.replacement).toMatch(/^1998-/);
  });

  it('respects 4 KB length cap and per-detector toggles', () => {
    expect(detectValues('a'.repeat(MAX_CANDIDATE_LENGTH + 1), { nowMs: NOW })).toEqual([]);
    expect(detectValues('#ff0000', { nowMs: NOW, toggles: { color: false } })).toEqual([]);
  });

  it('caches repeated lookups and evicts old entries cleanly', () => {
    const first = detectValues('#123456', { nowMs: NOW });
    const second = detectValues('#123456', { nowMs: NOW });
    expect(second).toBe(first);
    for (let i = 0; i < 210; i += 1) detectValues(`#${i.toString(16).padStart(6, '0')}`, { nowMs: NOW });
    expect(detectValues('#000001', { nowMs: NOW })).toHaveLength(1);
  });
});
