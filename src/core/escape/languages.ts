// Declarative list of escape languages: each has an escape and an unescape function.
// Example: findLanguage('java').escape('a"b') -> 'a\\"b'.
// Edge cases: `looksEscaped` powers the auto-detect toggle (unescaping changes the text => it was escaped).
import { escapeBackslash, unescapeBackslash, type BackslashSpec } from './backslash';
import { CSHARP, JAVA, JAVASCRIPT, JSON_SPEC, PHP_DOUBLE, PHP_SINGLE } from './backslashLanguages';
import { escapeHtml, escapeXml, unescapeHtml, unescapeXml } from './markup';
import * as quoting from './sqlAndCsharp';

export interface EscapeLanguage {
  readonly key: string;
  readonly title: string;
  readonly escape: (text: string) => string;
  readonly unescape: (text: string) => string;
}

function backslashLanguage(key: string, title: string, spec: BackslashSpec): EscapeLanguage {
  return {
    key,
    title,
    escape: (text) => escapeBackslash(text, spec),
    unescape: (text) => unescapeBackslash(text, spec),
  };
}

export const ESCAPE_LANGUAGES: readonly EscapeLanguage[] = [
  backslashLanguage('java', 'Java', JAVA),
  backslashLanguage('javascript', 'JavaScript', JAVASCRIPT),
  backslashLanguage('csharp', 'C#', CSHARP),
  { key: 'csharpVerbatim', title: 'C# verbatim', escape: quoting.escapeCsharpVerbatim, unescape: quoting.unescapeCsharpVerbatim },
  { key: 'csharpInterpolated', title: 'C# interpolated', escape: quoting.escapeCsharpInterpolated, unescape: quoting.unescapeCsharpInterpolated },
  { key: 'html', title: 'HTML', escape: escapeHtml, unescape: unescapeHtml },
  backslashLanguage('json', 'JSON', JSON_SPEC),
  { key: 'xml', title: 'XML', escape: escapeXml, unescape: unescapeXml },
  { key: 'sql', title: 'SQL', escape: quoting.escapeSql, unescape: quoting.unescapeSql },
  { key: 'sqlLike', title: 'SQL LIKE', escape: quoting.escapeSqlLike, unescape: quoting.unescapeSqlLike },
  backslashLanguage('phpDouble', 'PHP double-quoted', PHP_DOUBLE),
  backslashLanguage('phpSingle', 'PHP single-quoted', PHP_SINGLE),
];

export function looksEscaped(language: EscapeLanguage, text: string): boolean {
  return language.unescape(text) !== text;
}

export function toggleEscape(language: EscapeLanguage, text: string): string {
  return looksEscaped(language, text) ? language.unescape(text) : language.escape(text);
}
