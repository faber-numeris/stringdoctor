// Detects CSS/hex colors (#rgb, #rrggbb, #rrggbbaa, rgb(), hsl()) and converts between formats.
// Example: '#ff8000' -> summary 'rgb(255, 128, 0) / hsl(30, 100%, 50%)', cycles to rgb() on replace.
import { err, ok, type Result } from '../result';
import { type DecodedValue, type Detector, regexMatches } from './types';

interface Rgba {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

const COLOR_PATTERN = /(?:#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b|\brgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|\bhsla?\(\s*\d{1,3}\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\))/gu;
const HEX_RADIX = 16;
const MAX_CHANNEL = 255;
const FULL_ALPHA = 1;
const SHORT_HEX_LENGTH = 3;
const LONG_HEX_LENGTH = 6;
const ALPHA_HEX_LENGTH = 8;
const GREEN_BYTE_START = 2;
const BLUE_BYTE_START = 4;
const ALPHA_BYTE_START = 6;
const PERCENT = 100;
const HUE_MAX = 360;
const HUE_SEXTANT = 60;
const SEXTANTS = 6;
const GREEN_SEXTANT_OFFSET = 2;
const BLUE_SEXTANT_OFFSET = 4;
const HALF = 0.5;
const THREE = 3;
const ONE_THIRD = 1 / THREE;
const ONE_SIXTH = 1 / SEXTANTS;
const TWO_THIRDS = 2 / THREE;
const ALPHA_PART_INDEX = 4;
const RGB_PART_BLUE = 3;

function parseHexByte(raw: string, start: number): number {
  return Number.parseInt(raw.slice(start, start + 2), HEX_RADIX);
}

function parseHexColor(hex: string): Rgba | undefined {
  const raw = hex.slice(1);
  if (raw.length === SHORT_HEX_LENGTH) {
    const [r = '0', g = '0', b = '0'] = raw.split('').map((c) => c + c);
    return { r: Number.parseInt(r, HEX_RADIX), g: Number.parseInt(g, HEX_RADIX), b: Number.parseInt(b, HEX_RADIX), a: 1 };
  }
  if (raw.length !== LONG_HEX_LENGTH && raw.length !== ALPHA_HEX_LENGTH) {return undefined;}
  const r = parseHexByte(raw, 0);
  const g = parseHexByte(raw, GREEN_BYTE_START);
  const b = parseHexByte(raw, BLUE_BYTE_START);
  const a = raw.length === ALPHA_HEX_LENGTH ? parseHexByte(raw, ALPHA_BYTE_START) / MAX_CHANNEL : 1;
  return { r, g, b, a };
}

function parseRgbColor(text: string): Rgba | undefined {
  const parts = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)$/u.exec(text);
  if (parts === null) {return undefined;}
  const [r, g, b] = [Number(parts[1]), Number(parts[2]), Number(parts[RGB_PART_BLUE])];
  const a = parts[ALPHA_PART_INDEX] === undefined ? 1 : Number(parts[ALPHA_PART_INDEX]);
  if (r > MAX_CHANNEL || g > MAX_CHANNEL || b > MAX_CHANNEL || a > FULL_ALPHA) {return undefined;}
  return { r, g, b, a };
}

function hueToChannel(p: number, q: number, tInput: number): number {
  const t = tInput < 0 ? tInput + 1 : tInput > 1 ? tInput - 1 : tInput;
  if (t < ONE_SIXTH) {return p + (q - p) * SEXTANTS * t;}
  if (t < HALF) {return q;}
  if (t < TWO_THIRDS) {return p + (q - p) * (TWO_THIRDS - t) * SEXTANTS;}
  return p;
}

function parseHslColor(text: string): Rgba | undefined {
  const parts = /^hsla?\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%(?:\s*,\s*([0-9.]+))?\s*\)$/u.exec(text);
  if (parts === null) {return undefined;}
  const h = Number(parts[1]) / HUE_MAX;
  const s = Number(parts[2]) / PERCENT;
  const l = Number(parts[RGB_PART_BLUE]) / PERCENT;
  const a = parts[ALPHA_PART_INDEX] === undefined ? 1 : Number(parts[ALPHA_PART_INDEX]);
  if (h > 1 || s > 1 || l > 1 || a > FULL_ALPHA) {return undefined;}
  const q = l < HALF ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: Math.round(hueToChannel(p, q, h + ONE_THIRD) * MAX_CHANNEL),
    g: Math.round(hueToChannel(p, q, h) * MAX_CHANNEL),
    b: Math.round(hueToChannel(p, q, h - ONE_THIRD) * MAX_CHANNEL),
    a,
  };
}

function toHex(rgba: Rgba): string {
  const byte = (n: number) => Math.round(n).toString(HEX_RADIX).padStart(2, '0');
  const alpha = rgba.a < 1 ? byte(rgba.a * MAX_CHANNEL) : '';
  return `#${byte(rgba.r)}${byte(rgba.g)}${byte(rgba.b)}${alpha}`;
}

function toRgbString(rgba: Rgba): string {
  const base = `${String(rgba.r)}, ${String(rgba.g)}, ${String(rgba.b)}`;
  return rgba.a < 1 ? `rgba(${base}, ${String(Number(rgba.a.toFixed(2)))})` : `rgb(${base})`;
}

interface HslInput {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly max: number;
  readonly delta: number;
}

function computeHue(input: HslInput): number {
  const { r, g, b, max, delta } = input;
  if (delta === 0) {return 0;}
  const raw = max === r
    ? ((g - b) / delta) % SEXTANTS
    : max === g
      ? (b - r) / delta + GREEN_SEXTANT_OFFSET
      : (r - g) / delta + BLUE_SEXTANT_OFFSET;
  return Math.round((raw * HUE_SEXTANT + HUE_MAX) % HUE_MAX);
}

function toHslString(rgba: Rgba): string {
  const [r, g, b] = [rgba.r / MAX_CHANNEL, rgba.g / MAX_CHANNEL, rgba.b / MAX_CHANNEL];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
  const h = computeHue({ r, g, b, max, delta });
  const base = `${String(h)}, ${String(Math.round(s * PERCENT))}%, ${String(Math.round(l * PERCENT))}%`;
  return rgba.a < 1 ? `hsla(${base}, ${String(Number(rgba.a.toFixed(2)))})` : `hsl(${base})`;
}

function parseColor(candidate: string): { readonly rgba: Rgba; readonly kind: 'hex' | 'rgb' | 'hsl' } | undefined {
  if (candidate.startsWith('#')) {
    const rgba = parseHexColor(candidate);
    return rgba === undefined ? undefined : { rgba, kind: 'hex' };
  }
  if (candidate.startsWith('hsl')) {
    const rgba = parseHslColor(candidate);
    return rgba === undefined ? undefined : { rgba, kind: 'hsl' };
  }
  const rgba = parseRgbColor(candidate);
  return rgba === undefined ? undefined : { rgba, kind: 'rgb' };
}

function decodeColor(candidate: string): Result<DecodedValue> {
  const parsed = parseColor(candidate);
  if (parsed === undefined) {return err('Invalid color literal');}
  const hex = toHex(parsed.rgba);
  const rgb = toRgbString(parsed.rgba);
  const hsl = toHslString(parsed.rgba);
  const replacement = parsed.kind === 'hex' ? rgb : parsed.kind === 'rgb' ? hsl : hex;
  return ok({
    detectorId: 'color',
    label: 'Color',
    summary: `${hex} · ${rgb} · ${hsl}`,
    replacement,
    details: [`Hex: ${hex}`, `RGB: ${rgb}`, `HSL: ${hsl}`],
  });
}

export const colorDetector: Detector = {
  id: 'color',
  match: (text) => (!text.includes('#') && !text.includes('(') ? [] : regexMatches(text, COLOR_PATTERN)),
  decode: (candidate) => decodeColor(candidate),
};
