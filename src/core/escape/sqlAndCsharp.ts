// Quote-doubling codecs: SQL strings, C# verbatim (@"") and C# interpolated ($"") strings.
// Example: escapeSql("it's") -> "it''s"; escapeCsharpVerbatim('say "hi"') -> 'say ""hi""'.
// Edge cases: LIKE mode also escapes % and _ with a backslash; interpolated strings double braces.
import { escapeBackslash, unescapeBackslash } from './backslash';
import { CSHARP } from './backslashLanguages';

export function escapeSql(text: string): string {
  return text.replaceAll("'", "''");
}

export function unescapeSql(text: string): string {
  return text.replaceAll("''", "'");
}

export function escapeSqlLike(text: string): string {
  return escapeSql(text.replace(/[\\%_]/gu, (char) => `\\${char}`));
}

export function unescapeSqlLike(text: string): string {
  return unescapeSql(text).replace(/\\([\\%_])/gu, '$1');
}

export function escapeCsharpVerbatim(text: string): string {
  return text.replaceAll('"', '""');
}

export function unescapeCsharpVerbatim(text: string): string {
  return text.replaceAll('""', '"');
}

export function escapeCsharpInterpolated(text: string): string {
  return escapeBackslash(text, CSHARP).replace(/[{}]/gu, (brace) => brace + brace);
}

export function unescapeCsharpInterpolated(text: string): string {
  return unescapeBackslash(text, CSHARP).replaceAll('{{', '{').replaceAll('}}', '}');
}
