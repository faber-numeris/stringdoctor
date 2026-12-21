// Prints a JsonValue either compact or pretty with a chosen indent unit.
// Example: printJson(value, '  ') pretty-prints with two spaces; printJson(value, '') is minified.
// Edge cases: empty arrays/objects print as [] / {}; raw number and string text is emitted untouched.
import type { JsonValue } from './ast';

export function printJson(value: JsonValue, indentUnit: string): string {
  return indentUnit === '' ? printCompact(value) : printPretty(value, indentUnit, '');
}

function printCompact(value: JsonValue): string {
  switch (value.kind) {
    case 'null':
      return 'null';
    case 'boolean':
    case 'number':
    case 'string':
      return value.raw;
    case 'array':
      return `[${value.items.map(printCompact).join(',')}]`;
    case 'object':
      return `{${value.entries.map((entry) => `${entry.rawKey}:${printCompact(entry.value)}`).join(',')}}`;
  }
}

function printPretty(value: JsonValue, unit: string, currentIndent: string): string {
  const innerIndent = currentIndent + unit;
  const indents: Indents = { innerIndent, currentIndent };
  if (value.kind === 'array') {
    return wrap('[]', value.items.map((item) => printPretty(item, unit, innerIndent)), indents);
  }
  if (value.kind === 'object') {
    const lines = value.entries.map((entry) => `${entry.rawKey}: ${printPretty(entry.value, unit, innerIndent)}`);
    return wrap('{}', lines, indents);
  }
  return printCompact(value);
}

interface Indents {
  readonly innerIndent: string;
  readonly currentIndent: string;
}

function wrap(brackets: string, lines: readonly string[], indents: Indents): string {
  if (lines.length === 0) {return brackets;}
  const body = lines.map((line) => indents.innerIndent + line).join(',\n');
  return `${brackets.charAt(0)}\n${body}\n${indents.currentIndent}${brackets.charAt(1)}`;
}
