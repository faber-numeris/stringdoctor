// Builds a fast sortable string key for ASCII natural sort so 1M-line sorts avoid O(n log n) Intl.Collator calls.
// Example: asciiNaturalKey('file10') > asciiNaturalKey('file2'); returns undefined on non-ASCII or rare symbols.
// Edge cases: leading zeros normalize to equal primary keys (ties fall back to Intl.Collator); punctuation sorts before digits.
const DIGIT_ZERO = 48;
const DIGIT_NINE = 57;
const UPPER_A = 65;
const UPPER_Z = 90;
const LOWER_A = 97;
const LOWER_Z = 122;
const CASE_DELTA = 32;
const LENGTH_CHAR_OFFSET = 32; // keeps length tags in printable range, well under 0xFFFF
const MAX_NUMBER_DIGITS = 10_000;

// Matches Intl.Collator default ASCII order for common path/identifier separators: \t < space < _ < - < . < / < : < 0.
const PUNCTUATION_ORDER: ReadonlyMap<number, string> = new Map([
  ['\t'.charCodeAt(0), '\u0009'],
  [' '.charCodeAt(0), '\u0020'],
  ['_'.charCodeAt(0), '\u0021'],
  ['-'.charCodeAt(0), '\u0022'],
  ['.'.charCodeAt(0), '\u0023'],
  ['/'.charCodeAt(0), '\u0024'],
  [':'.charCodeAt(0), '\u0025'],
]);

function isDigit(code: number): boolean {
  return code >= DIGIT_ZERO && code <= DIGIT_NINE;
}

function mapNonDigit(code: number): string | undefined {
  if (code >= LOWER_A && code <= LOWER_Z) {return String.fromCharCode(code);}
  if (code >= UPPER_A && code <= UPPER_Z) {return String.fromCharCode(code + CASE_DELTA);}
  return PUNCTUATION_ORDER.get(code);
}

function encodeNumberRun(text: string, start: number): { readonly encoded: string; readonly end: number } | undefined {
  let end = start + 1;
  while (end < text.length && isDigit(text.charCodeAt(end))) {end += 1;}
  let firstNonZero = start;
  while (firstNonZero < end && text.charCodeAt(firstNonZero) === DIGIT_ZERO) {firstNonZero += 1;}
  const significantLength = end - firstNonZero;
  if (significantLength > MAX_NUMBER_DIGITS) {return undefined;}
  const digits = significantLength === 0 ? '0' : text.slice(firstNonZero, end);
  return { encoded: `0${String.fromCharCode(LENGTH_CHAR_OFFSET + significantLength)}${digits}`, end };
}

export function asciiNaturalKey(text: string): string | undefined {
  const parts: string[] = [];
  let index = 0;
  while (index < text.length) {
    const code = text.charCodeAt(index);
    if (isDigit(code)) {
      const run = encodeNumberRun(text, index);
      if (run === undefined) {return undefined;}
      parts.push(run.encoded);
      index = run.end;
      continue;
    }
    const mapped = mapNonDigit(code);
    if (mapped === undefined) {return undefined;}
    parts.push(mapped);
    index += 1;
  }
  return parts.join('');
}
