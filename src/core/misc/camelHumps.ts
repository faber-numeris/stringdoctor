// CamelHumps navigation: next/previous word boundary inside an identifier, reusing the case tokenizer.
// Example: nextHumpEnd('fooBarBaz', 0) -> 3; nextHumpEnd('fooBarBaz', 3) -> 6; previousHumpStart('fooBar', 6) -> 3.
// Edge cases: returns undefined when there is no further boundary (caller keeps the selection).
import { wordSpans } from '../text/tokenizer';

export function nextHumpEnd(text: string, offset: number): number | undefined {
  return wordSpans(text).find((span) => span.end > offset)?.end;
}

export function previousHumpStart(text: string, offset: number): number | undefined {
  return wordSpans(text).findLast((span) => span.start < offset)?.start;
}
