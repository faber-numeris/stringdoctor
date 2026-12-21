// Whitespace transforms on multi-line text; each line is handled independently.
// Example: trimLines('  a  \n b ') -> 'a\nb'; collapseWhitespace('a   b\t c') -> 'a b c'.
// Edge cases: newlines are never collapsed; "remove all spaces" keeps line structure.
const HORIZONTAL_SPACE = /[^\S\n]+/gu;

function mapEachLine(text: string, transform: (line: string) => string): string {
  return text.split('\n').map(transform).join('\n');
}

export function trimLines(text: string): string {
  return mapEachLine(text, (line) => line.trim());
}

export function trimTrailing(text: string): string {
  return mapEachLine(text, (line) => line.trimEnd());
}

export function trimLeading(text: string): string {
  return mapEachLine(text, (line) => line.trimStart());
}

export function collapseWhitespace(text: string): string {
  return text.replace(HORIZONTAL_SPACE, ' ');
}

export function removeAllSpaces(text: string): string {
  return text.replace(HORIZONTAL_SPACE, '');
}

export function removeAllNewlines(text: string): string {
  return text.replaceAll('\n', '');
}
