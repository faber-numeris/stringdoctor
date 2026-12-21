// Command table for the "encode" group: hashes, URL, Base64, hex, timestamps.
// Example: 'encode.sha256' replaces text with its lowercase hex SHA-256 digest.
// Edge cases: invalid input yields per-target errors (reported once by the adapter), never exceptions.
import { type Command, perText, perTextPure } from '../command';
import type { Result } from '../result';
import type { HashAlgorithm } from '../services/services';
import {
  decodeBase64, decodeHex, decodeUrl, decodeUrlForm, encodeBase64, encodeBase64UrlSafe, encodeHex, encodeUrl, encodeUrlForm,
} from './codecs';
import { toggleTimestamp } from './timestamp';

const HASHES: readonly (readonly [string, string, HashAlgorithm])[] = [
  ['md5', 'MD5', 'md5'],
  ['sha1', 'SHA-1', 'sha1'],
  ['sha256', 'SHA-256', 'sha256'],
  ['sha512', 'SHA-512', 'sha512'],
  ['sha3256', 'SHA3-256', 'sha3-256'],
  ['sha3512', 'SHA3-512', 'sha3-512'],
];

const hashCommands: readonly Command[] = HASHES.map(([name, title, algorithm]) => ({
  id: `encode.${name}`,
  title: `Hash ${title}`,
  group: 'encode',
  scope: 'selection',
  run: perTextPure((text, context) => context.services.hash.hashHex(algorithm, text)),
}));

function pure(id: string, title: string, transform: (text: string) => string): Command {
  return { id: `encode.${id}`, title, group: 'encode', scope: 'selection', run: perTextPure(transform) };
}

function fallible(id: string, title: string, transform: (text: string) => Result<string>): Command {
  return { id: `encode.${id}`, title, group: 'encode', scope: 'selection', run: perText(transform) };
}

const base64Encode: Command = {
  id: 'encode.base64Encode',
  title: 'Base64 encode',
  group: 'encode',
  scope: 'selection',
  run: perTextPure((text, context) => (context.settings.base64UrlSafe ? encodeBase64UrlSafe(text) : encodeBase64(text))),
};

const timestamp: Command = {
  id: 'encode.timestamp',
  title: 'ISO timestamp <-> epoch',
  group: 'encode',
  scope: 'selection',
  run: perText((text, context) => toggleTimestamp(text, context.settings.timestampUnit)),
};

export const ENCODE_COMMANDS: readonly Command[] = [
  ...hashCommands,
  pure('urlEncode', 'URL encode', encodeUrl),
  fallible('urlDecode', 'URL decode', decodeUrl),
  pure('urlEncodeForm', 'URL encode (form, + for space)', encodeUrlForm),
  fallible('urlDecodeForm', 'URL decode (form, + for space)', decodeUrlForm),
  base64Encode,
  pure('base64EncodeUrlSafe', 'Base64 encode (URL-safe)', encodeBase64UrlSafe),
  fallible('base64Decode', 'Base64 decode', decodeBase64),
  pure('hexEncode', 'Hex encode', encodeHex),
  fallible('hexDecode', 'Hex decode', decodeHex),
  timestamp,
];
