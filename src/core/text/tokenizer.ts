// Splits an identifier-like string into words in a single pass (no backtracking regexes).
// Example: "parseXML2Json" -> words [parse, XML, 2, Json]; "__a_b_" -> leading "__", trailing "_".
// Edge cases: Unicode letters (\p{Lu}/\p{Ll}), acronym ends (HTTPServer), brackets act as separators.
export interface TokenizedText {
  readonly leading: string;
  readonly words: readonly string[];
  readonly trailing: string;
}

type CharClass = 'upper' | 'lower' | 'digit' | 'separator';

const SEPARATOR_PATTERN = /^[_\-.[\]\s]$/u;
const UPPER_PATTERN = /^\p{Lu}$/u;
const BRACKET_PATTERN = /[[\]]/gu;
const DIGIT_PATTERN = /^\p{Nd}$/u;

function classify(char: string): CharClass {
  if (SEPARATOR_PATTERN.test(char)) {return 'separator';}
  if (DIGIT_PATTERN.test(char)) {return 'digit';}
  // Caseless letters (CJK...) behave like lowercase: they never start a new word on their own.
  return UPPER_PATTERN.test(char) ? 'upper' : 'lower';
}

function startsNewWord(previous: CharClass, current: CharClass, next: CharClass | undefined): boolean {
  if (previous === 'separator') {return true;}
  if ((previous === 'digit') !== (current === 'digit')) {return true;}
  if (previous === 'lower' && current === 'upper') {return true;}
  return previous === 'upper' && current === 'upper' && next === 'lower';
}

function splitWords(body: readonly string[]): string[] {
  const classes = body.map(classify);
  const words: string[] = [];
  let current: string[] = [];
  body.forEach((char, index) => {
    const currentClass = classes[index];
    const previousClass = classes[index - 1];
    if (currentClass === undefined) {return;}
    if (currentClass === 'separator') {
      flush();
      return;
    }
    if (previousClass !== undefined && startsNewWord(previousClass, currentClass, classes[index + 1])) {flush();}
    current.push(char);
  });
  flush();
  return words;

  function flush(): void {
    if (current.length > 0) {words.push(current.join(''));}
    current = [];
  }
}

function countEdgeSeparators(chars: readonly string[]): { leading: number; trailing: number } {
  const firstWord = chars.findIndex((char) => classify(char) !== 'separator');
  if (firstWord === -1) {return { leading: chars.length, trailing: 0 };}
  const lastWord = chars.findLastIndex((char) => classify(char) !== 'separator');
  return { leading: firstWord, trailing: chars.length - 1 - lastWord };
}

// Brackets only delimit indexes like "a[0]"; keeping a dangling "]" would leak into the output.
function withoutBrackets(chars: readonly string[]): string {
  return chars.join('').replace(BRACKET_PATTERN, '');
}

export function tokenize(text: string): TokenizedText {
  const chars = Array.from(text);
  const edges = countEdgeSeparators(chars);
  const bodyEnd = chars.length - edges.trailing;
  return {
    leading: withoutBrackets(chars.slice(0, edges.leading)),
    words: splitWords(chars.slice(edges.leading, bodyEnd)),
    trailing: withoutBrackets(chars.slice(bodyEnd)),
  };
}

export interface WordSpan {
  readonly start: number;
  readonly end: number;
}

/** UTF-16 offsets of every word in `text` (words are contiguous substrings in order). */
export function wordSpans(text: string): readonly WordSpan[] {
  const spans: WordSpan[] = [];
  let cursor = 0;
  for (const word of tokenize(text).words) {
    const start = text.indexOf(word, cursor);
    spans.push({ start, end: start + word.length });
    cursor = start + word.length;
  }
  return spans;
}
