// Generic backslash escape/unescape engine driven by a per-language spec table.
// Example: escapeBackslash('a"b\n', JAVA) -> 'a\\"b\\n'; unescapeBackslash('\\u0041', JAVA) -> 'A'.
// Edge cases: invalid sequences (\q, \u12) are left untouched; surrogate pairs pass through unharmed.
export interface BackslashSpec {
  /** Character -> escape sequence, e.g. '\n' -> '\\n'. */
  readonly escapes: ReadonlyMap<string, string>;
  /** Letter after the backslash -> character, e.g. 'n' -> '\n'. */
  readonly unescapes: ReadonlyMap<string, string>;
  readonly allowBraceUnicode: boolean;
  readonly allowHexByte: boolean;
  /** Whether other control characters become \uXXXX (false for PHP single quotes, which have no such escapes). */
  readonly escapeControls: boolean;
}

const HEX_RADIX = 16;
const FIRST_PRINTABLE_CODE = 0x20; // everything below is a control character
const UNICODE_DIGITS = 4;
const MAX_CODE_POINT = 0x10ffff;
const LONGEST_NUMERIC_ESCAPE = 9; // u{10FFFF}
const HEX_BYTE_ESCAPE_LENGTH = 4; // \xHH
const FOUR_HEX = /^u([0-9a-fA-F]{4})/u;
const BRACED_HEX = /^u\{([0-9a-fA-F]{1,6})\}/u;
const TWO_HEX = /^x([0-9a-fA-F]{2})/u;

export function toUnicodeEscape(codeUnit: number): string {
  return `\\u${codeUnit.toString(HEX_RADIX).padStart(UNICODE_DIGITS, '0')}`;
}

function escapeCodePoint(char: string, spec: BackslashSpec): string {
  const mapped = spec.escapes.get(char);
  if (mapped !== undefined) {return mapped;}
  const code = char.codePointAt(0) ?? 0;
  return spec.escapeControls && code < FIRST_PRINTABLE_CODE ? toUnicodeEscape(code) : char;
}

export function escapeBackslash(text: string, spec: BackslashSpec): string {
  return Array.from(text, (char) => escapeCodePoint(char, spec)).join('');
}

interface Decoded {
  readonly value: string;
  readonly length: number;
}

function decodeHex(match: RegExpExecArray | null, length: number): Decoded | undefined {
  const digits = match?.[1];
  if (digits === undefined) {return undefined;}
  const code = Number.parseInt(digits, HEX_RADIX);
  return code > MAX_CODE_POINT ? undefined : { value: String.fromCodePoint(code), length };
}

function decodeNumeric(rest: string, spec: BackslashSpec): Decoded | undefined {
  const fourDigits = decodeHex(FOUR_HEX.exec(rest), UNICODE_DIGITS + 2);
  if (fourDigits !== undefined) {return fourDigits;}
  const braced = BRACED_HEX.exec(rest);
  if (spec.allowBraceUnicode && braced !== null) {return decodeHex(braced, braced[0].length + 1);}
  return spec.allowHexByte ? decodeHex(TWO_HEX.exec(rest), HEX_BYTE_ESCAPE_LENGTH) : undefined;
}

function decodeAt(text: string, index: number, spec: BackslashSpec): Decoded | undefined {
  if (text.charAt(index) !== '\\') {return undefined;}
  const letter = text.charAt(index + 1);
  const simple = spec.unescapes.get(letter);
  if (simple !== undefined) {return { value: simple, length: 2 };}
  return decodeNumeric(text.slice(index + 1, index + 1 + LONGEST_NUMERIC_ESCAPE), spec);
}

export function unescapeBackslash(text: string, spec: BackslashSpec): string {
  const parts: string[] = [];
  let index = 0;
  while (index < text.length) {
    const decoded = decodeAt(text, index, spec);
    parts.push(decoded?.value ?? text.charAt(index));
    index += decoded?.length ?? 1;
  }
  return parts.join('');
}
