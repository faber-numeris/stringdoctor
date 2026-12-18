// Spec tables for the backslash-style languages (Java, JavaScript, C#, JSON, PHP).
// Example: JAVA escapes '"' as '\\"'; PHP_SINGLE only escapes the single quote and the backslash.
// Edge cases: JSON never escapes '/' but understands '\/'; PHP double quotes also escape '$'.
import type { BackslashSpec } from './backslash';

type Pairs = readonly (readonly [string, string])[];

const COMMON_PAIRS: Pairs = [
  ['\\', '\\\\'], ['\n', '\\n'], ['\r', '\\r'], ['\t', '\\t'], ['\b', '\\b'], ['\f', '\\f'],
];

interface SpecInput {
  readonly extra?: Pairs;
  readonly withoutCommon?: boolean;
  readonly allowBraceUnicode?: boolean;
  readonly allowHexByte?: boolean;
  readonly keepControls?: boolean;
  /** Letters that unescape although they are not produced by escaping (e.g. JSON's '\/'). */
  readonly unescapeOnly?: Pairs;
}

function makeSpec(input: SpecInput): BackslashSpec {
  const common = input.withoutCommon === true ? [] : COMMON_PAIRS;
  const pairs: Pairs = [...common, ...(input.extra ?? [])];
  const unescapes = pairs.map(([char, escaped]) => [escaped.slice(1), char] as const);
  return {
    escapes: new Map(pairs),
    unescapes: new Map([...unescapes, ...(input.unescapeOnly ?? [])]),
    allowBraceUnicode: input.allowBraceUnicode === true,
    allowHexByte: input.allowHexByte === true,
    escapeControls: input.keepControls !== true,
  };
}

const DOUBLE_QUOTE: Pairs = [['"', '\\"']];
const BOTH_QUOTES: Pairs = [['"', '\\"'], ["'", "\\'"]];

export const JAVA = makeSpec({ extra: DOUBLE_QUOTE, unescapeOnly: [["'", "'"]] });
export const JAVASCRIPT = makeSpec({
  extra: [...BOTH_QUOTES, ['\v', '\\v']], allowBraceUnicode: true, allowHexByte: true, unescapeOnly: [['`', '`']],
});
export const CSHARP = makeSpec({
  extra: [...BOTH_QUOTES, ['\0', '\\0']], allowHexByte: true, unescapeOnly: [['a', '\x07'], ['v', '\v']],
});
export const JSON_SPEC = makeSpec({ extra: DOUBLE_QUOTE, unescapeOnly: [['/', '/']] });
export const PHP_DOUBLE = makeSpec({
  extra: [['"', '\\"'], ['$', '\\$'], ['\v', '\\v'], ['\x1b', '\\e']], allowBraceUnicode: true, allowHexByte: true,
});
export const PHP_SINGLE = makeSpec({ withoutCommon: true, keepControls: true, extra: [['\\', '\\\\'], ["'", "\\'"]] });
