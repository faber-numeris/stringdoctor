import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { ESCAPE_COMMANDS } from '../../src/core/escape/commands';
import { ESCAPE_LANGUAGES } from '../../src/core/escape/languages';
import { checkProperty, createRunner } from '../helpers';

const run = createRunner(ESCAPE_COMMANDS);
const one = (id: string, text: string): string => run(id, [text])[0] ?? '';

describe('escape', () => {
  it.each([
    ['escape.java', 'a"b\n\t\\', 'a\\"b\\n\\t\\\\'],
    ['escape.javascript', `it's "x"`, `it\\'s \\"x\\"`],
    ['escape.json', 'a/b\u0001', 'a/b\\u0001'],
    ['escape.csharpVerbatim', 'say "hi"', 'say ""hi""'],
    ['escape.csharpInterpolated', '{x}"', '{{x}}\\"'],
    ['escape.html', `<a href="x">é'&`, '&lt;a href=&quot;x&quot;&gt;&eacute;&#39;&amp;'],
    ['escape.xml', `<a b='1'>&`, '&lt;a b=&apos;1&apos;&gt;&amp;'],
    ['escape.sql', "it's", "it''s"],
    ['escape.sqlLike', "50%_'", "50\\%\\_''"],
    ['escape.phpDouble', '$x "y"', '\\$x \\"y\\"'],
    ['escape.phpSingle', "it's \\ \n", "it\\'s \\\\ \n"],
    ['escape.diacriticsToAscii', 'Straße café Łódź Ærø', 'Strasse cafe Lodz AEro'],
    ['escape.nonAsciiToUnicode', 'é😀a', '\\u00e9\\ud83d\\ude00a'],
    ['escape.unicodeToString', '\\u00e9 \\u{1F600} \\u12', 'é 😀 \\u12'],
  ])('%s turns %j into %j', (id, input, expected) => {
    expect(one(id, input)).toBe(expected);
  });

  it.each([
    ['escape.unescapeJava', 'a\\"b\\n\\u0041\\q\\u12', 'a"b\nA\\q\\u12'],
    ['escape.unescapeJavascript', '\\x41\\u{1F600}\\`', 'A😀`'],
    ['escape.unescapeJson', '\\/\\"', '/"'],
    ['escape.unescapeHtml', '&lt;&#65;&#x42;&eacute;&bogus;&#0;', '<ABé&bogus;&#0;'],
    ['escape.unescapeXml', '&lt;&apos;&eacute;', "<'&eacute;"],
    ['escape.unescapeSqlLike', "50\\%\\_''", "50%_'"],
  ])('%s turns %j into %j', (id, input, expected) => {
    expect(one(id, input)).toBe(expected);
  });

  it('toggle escapes plain text and unescapes escaped text', () => {
    expect(one('escape.toggleJava', 'a"b')).toBe('a\\"b');
    expect(one('escape.toggleJava', 'a\\"b')).toBe('a"b');
  });

  it.each(['NFC', 'NFD', 'NFKC', 'NFKD'])('normalizes to %s', (form) => {
    expect(one(`escape.normalize${form}`, 'e\u0301')).toBe('e\u0301'.normalize(form as 'NFC'));
  });

  it.each(ESCAPE_LANGUAGES.filter((language) => language.key !== 'sqlLike'))(
    '$key unescape(escape(x)) returns x',
    (language) => {
      checkProperty(fc.property(fc.string({ unit: 'binary' }), (text) => {
        // HTML and XML numeric edge: lone surrogates cannot round trip through entities.
        if (/[\ud800-\udfff]/u.test(text) && ['html', 'xml'].includes(language.key)) return;
        expect(language.unescape(language.escape(text))).toBe(text);
      }));
    },
  );

  it('round trips the SQL LIKE wildcards', () => {
    const like = ESCAPE_LANGUAGES.find((language) => language.key === 'sqlLike');
    expect(like?.unescape(like.escape("%_\\'x"))).toBe("%_\\'x");
  });

  it('round trips non-ASCII through \\u escapes', () => {
    checkProperty(fc.property(fc.string({ unit: 'binary' }), (text) => {
      expect(one('escape.unicodeToString', one('escape.nonAsciiToUnicode', text))).toBe(text);
    }));
  });
});
