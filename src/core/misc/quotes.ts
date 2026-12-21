// Quote tools: cycle " -> ' -> `, strict swap, straighten and educate (typographic) quotes.
// Example: cycleQuote('"it\'s"') -> "'it\\'s'"; straightenQuotes('“hi”') -> '"hi"'.
// Edge cases: inner escapes are re-balanced for the new quote; unquoted text yields an error.
import { err, ok, type Result } from '../result';

const CYCLE = ['"', "'", '`'] as const;
const BACKSLASH = '\\';
const DOUBLE_QUOTES = /[«»„“”]/gu;
const SINGLE_QUOTES = /[‚‘’]/gu;
const OPENING_CONTEXT = /[\s([{<—–-]/u;

function outerQuote(text: string): string | undefined {
  const first = text.charAt(0);
  const isQuoted = text.length >= 2 && text.endsWith(first);
  return isQuoted && CYCLE.some((quote) => quote === first) ? first : undefined;
}

function rebalance(body: string, oldQuote: string, newQuote: string): string {
  const output: string[] = [];
  for (let index = 0; index < body.length; index += 1) {
    const char = body.charAt(index);
    const escapedChar = char === BACKSLASH ? body.charAt(index + 1) : '';
    if (escapedChar !== '') {index += 1;}
    output.push(rebalanceToken(char, escapedChar, { oldQuote, newQuote }));
  }
  return output.join('');
}

interface QuotePair {
  readonly oldQuote: string;
  readonly newQuote: string;
}

function rebalanceToken(char: string, escapedChar: string, quotes: QuotePair): string {
  if (escapedChar === quotes.oldQuote) {return quotes.oldQuote;}
  if (escapedChar === quotes.newQuote) {return BACKSLASH + quotes.newQuote;}
  if (escapedChar !== '') {return char + escapedChar;}
  return char === quotes.newQuote ? BACKSLASH + char : char;
}

function requantify(text: string, pick: (quote: string) => string): Result<string> {
  const quote = outerQuote(text);
  if (quote === undefined) {return err('Not a quoted string');}
  const next = pick(quote);
  return ok(next + rebalance(text.slice(1, -1), quote, next) + next);
}

export function cycleQuote(text: string): Result<string> {
  return requantify(text, (quote) => CYCLE[(CYCLE.indexOf(quote as (typeof CYCLE)[number]) + 1) % CYCLE.length] ?? quote);
}

export function swapQuote(text: string): Result<string> {
  const quote = outerQuote(text);
  if (quote !== '"' && quote !== "'") {return err('Not a single- or double-quoted string');}
  return requantify(text, (current) => (current === '"' ? "'" : '"'));
}

export function straightenQuotes(text: string): string {
  return text.replace(DOUBLE_QUOTES, '"').replace(SINGLE_QUOTES, "'");
}

function isOpeningPosition(text: string, index: number): boolean {
  const previous = text.charAt(index - 1);
  return index === 0 || OPENING_CONTEXT.test(previous);
}

export function educateQuotes(text: string): string {
  return Array.from(text, (char, index) => {
    if (char === '"') {return isOpeningPosition(text, index) ? '“' : '”';}
    if (char === "'") {return isOpeningPosition(text, index) ? '‘' : '’';}
    return char;
  }).join('');
}
