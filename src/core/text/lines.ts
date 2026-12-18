// Line helpers on '\n'-normalized text (the adapter converts from/to the document EOL).
// Example: splitLines('a\nb\n') -> { lines: ['a','b'], hasTrailingNewline: true }.
// Edge cases: a single trailing newline is remembered so sorting never moves the empty last "line".
export interface SplitText {
  readonly lines: readonly string[];
  readonly hasTrailingNewline: boolean;
}

export function splitLines(text: string): SplitText {
  const hasTrailingNewline = text.endsWith('\n');
  const body = hasTrailingNewline ? text.slice(0, -1) : text;
  return { lines: body.split('\n'), hasTrailingNewline };
}

export function joinLines(lines: readonly string[], hasTrailingNewline: boolean): string {
  const body = lines.join('\n');
  return hasTrailingNewline ? `${body}\n` : body;
}

export function normalizeEol(text: string): string {
  return text.replace(/\r\n?/gu, '\n');
}

/** Applies a line-list transform to one text, keeping its trailing newline. */
export function mapLines(text: string, transform: (lines: readonly string[]) => readonly string[]): string {
  const { lines, hasTrailingNewline } = splitLines(text);
  return joinLines(transform(lines), hasTrailingNewline);
}

/**
 * Group transform: with several selections each selection is one item,
 * with a single selection its lines are the items.
 */
export function overItems(texts: readonly string[], transform: (items: readonly string[]) => readonly string[]): readonly string[] {
  const [only] = texts;
  if (texts.length !== 1 || only === undefined) return transform(texts);
  return [mapLines(only, transform)];
}
