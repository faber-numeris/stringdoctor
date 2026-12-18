import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { ENCODE_COMMANDS } from '../../src/core/encode/commands';
import { decodeBase64, decodeHex, decodeUrl, encodeBase64, encodeBase64UrlSafe, encodeHex, encodeUrl } from '../../src/core/encode/codecs';
import type { HashAlgorithm, HashProvider } from '../../src/core/services/services';
import { nodeHashProvider } from '../../src/vscode/hash/nodeHash';
import { webHashProvider } from '../../src/vscode/hash/webHash';
import { checkProperty, createRunner, makeContext } from '../helpers';

const ABC_VECTORS: Record<HashAlgorithm, string> = {
  md5: '900150983cd24fb0d6963f7d28e17f72',
  sha1: 'a9993e364706816aba3e25717850c26c9cd0d89d',
  sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  sha512: 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
  'sha3-256': '3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532',
  'sha3-512': 'b751850b1a57168a5693cd924b6b096e08f621827444f70d884f5d0240d2712e10e116e9192af3c91a7ec57647e3934057340b4cf408d5a56592f8274eec53f0',
};
const providers: [string, HashProvider][] = [['node', nodeHashProvider], ['web', webHashProvider]];

describe('hash providers', () => {
  describe.each(providers)('%s provider', (_name, provider) => {
    it.each(Object.entries(ABC_VECTORS))('%s of "abc" matches the known answer', (algorithm, expected) => {
      expect(provider.hashHex(algorithm as HashAlgorithm, 'abc')).toBe(expected);
    });
  });

  it('desktop and web agree on non-ASCII input', () => {
    for (const algorithm of Object.keys(ABC_VECTORS) as HashAlgorithm[]) {
      expect(webHashProvider.hashHex(algorithm, 'héllo 😀')).toBe(nodeHashProvider.hashHex(algorithm, 'héllo 😀'));
    }
  });

  it('hash commands use the injected provider', () => {
    const run = createRunner(ENCODE_COMMANDS, makeContext({}, {}, webHashProvider));
    expect(run('encode.sha1', ['abc'])).toEqual([ABC_VECTORS.sha1]);
  });
});

describe('codecs', () => {
  const run = createRunner(ENCODE_COMMANDS);

  it.each([
    ['encode.urlEncode', 'a b&c/é', 'a%20b%26c%2F%C3%A9'],
    ['encode.urlEncodeForm', 'a b', 'a+b'],
    ['encode.urlDecodeForm', 'a+b%21', 'a b!'],
    ['encode.base64Encode', 'héllo', 'aMOpbGxv'],
    ['encode.base64EncodeUrlSafe', '??>>', 'Pz8-Pg'],
    ['encode.base64Decode', ' aMOp\nbGxv ', 'héllo'],
    ['encode.base64Decode', 'Pz8-Pg', '??>>'],
    ['encode.hexEncode', 'hé', '68c3a9'],
    ['encode.hexDecode', '0x68 0xc3a9', 'hé'],
  ])('%s turns %j into %j', (id, input, expected) => {
    expect(run(id, [input])).toEqual([expected]);
  });

  it.each([
    ['encode.urlDecode', '%E0%A4%A'], ['encode.base64Decode', '***'], ['encode.base64Decode', '/w=='],
    ['encode.hexDecode', 'abc'], ['encode.hexDecode', 'zz'],
  ])('%s rejects %j without throwing', (id, input) => {
    expect(run(id, [input])[0]).toMatch(/^ERR:/);
  });

  it('base64 respects the url-safe setting', () => {
    const urlSafe = createRunner(ENCODE_COMMANDS, makeContext({ base64UrlSafe: true }));
    expect(urlSafe('encode.base64Encode', ['??>>'])).toEqual(['Pz8-Pg']);
  });

  it('round trips URL, Base64 and hex for arbitrary text', () => {
    checkProperty(fc.property(fc.string({ unit: 'grapheme' }), (text) => {
      expect(decodeUrl(encodeUrl(text))).toEqual({ ok: true, value: text });
      expect(decodeBase64(encodeBase64(text))).toEqual({ ok: true, value: text });
      expect(decodeBase64(encodeBase64UrlSafe(text))).toEqual({ ok: true, value: text });
      expect(decodeHex(encodeHex(text))).toEqual({ ok: true, value: text });
    }));
  });
});

describe('timestamps', () => {
  it.each([
    ['1700000000', 'seconds auto-detected', '2023-11-14T22:13:20.000Z'],
    ['1700000000000', 'millis auto-detected', '2023-11-14T22:13:20.000Z'],
    ['2023-11-14T22:13:20.000Z', 'ISO to millis', '1700000000000'],
  ])('%s (%s) becomes %s', (input, _label, expected) => {
    expect(createRunner(ENCODE_COMMANDS)('encode.timestamp', [input])).toEqual([expected]);
  });

  it('honors the seconds unit setting both ways', () => {
    const seconds = createRunner(ENCODE_COMMANDS, makeContext({ timestampUnit: 'seconds' }));
    expect(seconds('encode.timestamp', ['2023-11-14T22:13:20.000Z'])).toEqual(['1700000000']);
    expect(seconds('encode.timestamp', ['1700000000'])).toEqual(['2023-11-14T22:13:20.000Z']);
  });

  it('reports invalid input', () => {
    expect(createRunner(ENCODE_COMMANDS)('encode.timestamp', ['nope', '99999999999999999'])).toEqual([
      'ERR:Not a timestamp: nope', 'ERR:Epoch out of range: 99999999999999999',
    ]);
  });
});
