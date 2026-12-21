// HTML and XML entity codecs.
// Example: escapeHtml('<é>') -> '&lt;&eacute;&gt;'; unescapeHtml('&#65;&amp;') -> 'A&'.
// Edge cases: unknown or out-of-range entities are left as-is; XML only knows its five entities.
import { ENTITY_NAMES, NAMED_ENTITIES } from './entities';

const ENTITY_PATTERN = /&(#[xX][0-9a-fA-F]+|#[0-9]+|[A-Za-z][A-Za-z0-9]*);/gu;
const HEX_RADIX = 16;
const DECIMAL_RADIX = 10;
const MAX_CODE_POINT = 0x10ffff;
const ASCII_LIMIT = 0x7f;
const XML_ENTITIES: ReadonlyMap<string, string> = new Map([['amp', '&'], ['lt', '<'], ['gt', '>'], ['quot', '"'], ['apos', "'"]]);
const XML_NAMES: ReadonlyMap<string, string> = new Map([...XML_ENTITIES].map(([name, char]) => [char, name] as const));

function decodeNumeric(body: string): string | undefined {
  const isHex = body.startsWith('#x') || body.startsWith('#X');
  const code = Number.parseInt(body.slice(isHex ? 2 : 1), isHex ? HEX_RADIX : DECIMAL_RADIX);
  return code > 0 && code <= MAX_CODE_POINT ? String.fromCodePoint(code) : undefined;
}

function unescapeEntities(text: string, names: ReadonlyMap<string, string>): string {
  return text.replace(ENTITY_PATTERN, (whole, body: string) => {
    const decoded = body.startsWith('#') ? decodeNumeric(body) : names.get(body);
    return decoded ?? whole;
  });
}

export function unescapeHtml(text: string): string {
  return unescapeEntities(text, NAMED_ENTITIES);
}

export function unescapeXml(text: string): string {
  return unescapeEntities(text, XML_ENTITIES);
}

function htmlEntityFor(char: string): string {
  if (char === "'") {return '&#39;';} // &apos; is not an HTML 4 entity
  const name = ENTITY_NAMES.get(char);
  const isEscapable = name !== undefined && ((char.codePointAt(0) ?? 0) > ASCII_LIMIT || '&<>"'.includes(char));
  return isEscapable ? `&${name};` : char;
}

export function escapeHtml(text: string): string {
  return Array.from(text, htmlEntityFor).join('');
}

export function escapeXml(text: string): string {
  return Array.from(text, (char) => {
    const name = XML_NAMES.get(char);
    return name === undefined ? char : `&${name};`;
  }).join('');
}
