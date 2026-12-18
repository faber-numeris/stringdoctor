import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONVERT_COMMANDS } from '../../../src/core/extras/convert/commands';
import { CONVERT_TOML_COMMANDS } from '../../../src/core/extras/convert/tomlCommands';
import { jsonToGo } from '../../../src/core/extras/convert/jsonToGo';
import { createRunner, makeContext } from '../../helpers';

const GOLDEN_DIR = join(process.cwd(), 'test', 'golden', 'convert');
const golden = (name: string) => readFileSync(join(GOLDEN_DIR, name), 'utf8').trimEnd();
const run = (id: string, input: string[], args: Record<string, string> = {}) =>
  createRunner([...CONVERT_COMMANDS, ...CONVERT_TOML_COMMANDS], makeContext({}, args))(id, input);

describe('converter golden files', () => {
  it.each([
    ['convert.jsonToGo', 'jsonToGo.in', 'jsonToGo.out'],
    ['convert.jsonToTs', 'jsonToTs.in', 'jsonToTs.out'],
    ['convert.jsonToZod', 'jsonToZod.in', 'jsonToZod.out'],
    ['convert.jsonCsv', 'csvToJson.in', 'csvToJson.out'],
    ['convert.queryJson', 'queryToJson.in', 'queryToJson.out'],
    ['convert.curlFetch', 'curlToFetch.in', 'curlToFetch.out'],
    ['convert.curlToGoHttp', 'curlToFetch.in', 'curlToGoHttp.out'],
    ['convert.envJson', 'envToJson.in', 'envToJson.out'],
  ])('%s matches golden file %s', (id, inputFile, outputFile) => {
    expect(run(id, [golden(inputFile)])).toEqual([golden(outputFile)]);
  });

  it('converts JSON <-> TOML matching golden output', () => {
    const toml = run('convert.jsonToml', [golden('jsonToToml.in')])[0] ?? '';
    expect(toml.trim()).toBe(golden('jsonToToml.out'));
    expect(JSON.parse(run('convert.jsonToml', [toml])[0] ?? '')).toEqual(JSON.parse(golden('jsonToToml.in')));
  });

  it('converts .env to sanitized Kubernetes ConfigMap and Secret matching golden output', () => {
    expect(run('convert.envToK8sConfigMap', [golden('envToJson.in')], { name: 'My App_Cfg!' })).toEqual([golden('envToK8sConfigMap.out')]);
    expect(run('convert.envToK8sSecret', [golden('envToJson.in')], { name: 'My App Secret' })).toEqual([golden('envToK8sSecret.out')]);
  });
});

describe('converter round-trips and edge cases', () => {
  it('supports Go struct options (no omitempty, no pointers, array root, primitive root)', () => {
    const plain = jsonToGo('{"id":1,"opt":null}', { omitempty: false, pointersForOptional: false, rootName: 'User' });
    expect(plain).toEqual({ ok: true, value: 'type User struct {\n\tID int64 `json:"id"`\n\tOpt any `json:"opt"`\n}' });
    expect(jsonToGo('[{"a":1}]')).toEqual({ ok: true, value: 'type RootList = []Root\n\ntype Root struct {\n\tA int64 `json:"a,omitempty"`\n}' });
    expect(jsonToGo('123')).toEqual({ ok: true, value: 'type Root = int64' });
  });

  it('round-trips CSV <-> JSON, Query <-> JSON, fetch <-> cURL, and .env <-> JSON', () => {
    const csvOut = run('convert.jsonCsv', [golden('csvToJson.out')])[0] ?? '';
    expect(csvOut.replaceAll('\r\n', '\n')).toBe(golden('csvToJson.in'));

    const qOut = run('convert.queryJson', [golden('queryToJson.out')])[0] ?? '';
    expect(qOut).toBe('q=hello%20world&tag=go&tag=ts');

    const curlBack = run('convert.curlFetch', [golden('curlToFetch.out')])[0] ?? '';
    expect(curlBack).toContain('-X POST');
    expect(curlBack).toContain("'https://api.example.com/items'");

    const envBack = run('convert.envJson', [golden('envToJson.out')])[0] ?? '';
    expect(envBack).toBe('PORT=8080\nAPP_NAME="My App"\nDB_HOST=localhost');
  });

  it('reports clear errors on invalid inputs instead of throwing', () => {
    expect(run('convert.jsonToGo', ['{bad'])[0]).toMatch(/^ERR:/);
    expect(run('convert.jsonToTs', ['{bad'])[0]).toMatch(/^ERR:/);
    expect(run('convert.jsonToZod', ['{bad'])[0]).toMatch(/^ERR:/);
    expect(run('convert.jsonToml', ['[1, 2]'])[0]).toMatch(/^ERR:TOML root/);
    expect(run('convert.jsonToml', ['= bad ='])[0]).toMatch(/^ERR:/);
    expect(run('convert.jsonCsv', ['[1, 2]'])[0]).toMatch(/^ERR:Every array element/);
    expect(run('convert.jsonCsv', ['{}'])[0]).toMatch(/^ERR:Expected a non-empty/);
    expect(run('convert.jsonCsv', [''])[0]).toMatch(/^ERR:Input is empty/);
    expect(run('convert.queryJson', ['%ZZ'])[0]).toMatch(/^ERR:Invalid percent/);
    expect(run('convert.curlFetch', ['wget https://a.b'])[0]).toMatch(/^ERR:Could not parse/);
    expect(run('convert.curlToGoHttp', ['wget https://a.b'])[0]).toMatch(/^ERR:Expected a curl/);
    expect(run('convert.curlFetch', ['curl https://a.b -H badheader'])[0]).toBe('fetch("https://a.b");');
    expect(run('convert.curlFetch', ['fetch("https://a.b", {bad})'])[0]).toMatch(/^ERR:fetch\(\) options/);
    expect(run('convert.curlFetch', ['notFetch()'])[0]).toMatch(/^ERR:Could not parse/);
    expect(run('convert.curlToGoHttp', ['curl -X GET'])[0]).toMatch(/^ERR:Could not find URL/);
    expect(run('convert.envJson', ['NOT_AN_ENV_LINE'])[0]).toMatch(/^ERR:Invalid \.env/);
    expect(run('convert.envJson', ['   '])[0]).toMatch(/^ERR:Input is empty/);
    expect(run('convert.envJson', ['# only comments\n'])[0]).toMatch(/^ERR:No environment/);
    expect(run('convert.envJson', ['{bad}'])[0]).toMatch(/^ERR:/);
    expect(run('convert.envToK8sConfigMap', ['BAD'])[0]).toMatch(/^ERR:/);
    expect(run('convert.envToK8sSecret', ['BAD'])[0]).toMatch(/^ERR:/);
  });

  it('handles complex shapes, quotes, long curl flags, and edge inputs', () => {
    const complex = JSON.stringify([
      {
        '1st-key': {},
        emptyArr: [],
        arr: [[1], [2.5]],
        nested: { a: 1, dt: '2026-01-01T00:00:00Z' },
        mix: [1, 'x', true, null],
      },
      {
        '1st-key': { dup: true },
        nested: { a: 2, dt: 'plain', extra: null },
        mix: [null, 'y', [false]],
      },
    ]);
    const tsOut = run('convert.jsonToTs', [complex])[0] ?? '';
    expect(tsOut).toContain('export type Root =');
    expect(tsOut).toContain('"1st-key":');
    const zodOut = run('convert.jsonToZod', [complex])[0] ?? '';
    expect(zodOut).toContain('z.object(');
    expect(run('convert.jsonToZod', ['{}'])[0]).toContain('z.object({})');
    expect(zodOut).toContain('"1st-key":');

    expect(run('convert.jsonToTs', ['{"nested":{"x":1},"nested2":{"y":2},"a":{"z":1},"a2":{"z":2},"_":[{"$":1}]}'])[0]).toContain(
      'export interface',
    );

    const longCurl = 'curl --request PUT --url "https://api.test/v\\"1\\"" --header "X-Test: val" --user "u:p" --data-raw "hello"';
    const fetchOut = run('convert.curlFetch', [longCurl])[0] ?? '';
    expect(fetchOut).toContain('"method": "PUT"');
    expect(fetchOut).toContain('"Authorization": "Basic ');
    expect(run('convert.curlFetch', ['curl -G -u a:b --data "q=1" https://api.test/s'])[0]).toContain('"method": "GET"');
    expect(run('convert.curlFetch', ['fetch("https://api.test", {"body":{"a":1}})'])[0]).toContain('-d \'{"a":1}\'');
    expect(run('convert.curlToGoHttp', ['curl https://api.test -d "hi"'])[0]).toContain('"POST"');

    const csvCrlf = 'name,note\r\n"A,B","say ""hi"""\r\nC,123';
    const csvParsed = run('convert.jsonCsv', [csvCrlf])[0] ?? '';
    expect(csvParsed).toContain('"say \\"hi\\""');
    expect(run('convert.jsonCsv', ['[{"a":null,"b":true,"c":{"k":1}}]'])[0]).toBe('a,b,c\n,true,"{""k"":1}"');

    const envRes = run('convert.envJson', ["SINGLE='val' # kept\nDOUBLE=\"line\\nnext\"\nPLAIN=ok # inline comment\n"])[0] ?? '';
    expect(envRes).toContain('"PLAIN": "ok"');
    expect(run('convert.envJson', ['{"A":null,"B":{"x":1}}'])[0]).toBe('A=\nB="{\\"x\\":1}"');
    expect(run('convert.envToK8sConfigMap', ['A=1'], { name: '!!!' })[0]).toContain('name: app-env');

    expect(run('convert.queryJson', ['?empty=&a=1&b=two'])[0]).toContain('"empty": ""');
    expect(run('convert.queryJson', ['?&&flag&k=v+1'])[0]).toContain('"flag": ""');
    expect(run('convert.queryJson', ['?'])[0]).toBe('{}');
    expect(run('convert.queryJson', [''])[0]).toMatch(/^ERR:Input is empty/);
    expect(run('convert.queryJson', ['{bad}'])[0]).toMatch(/^ERR:/);
    expect(run('convert.queryJson', ['{"a":null,"b":true,"arr":[1,2],"obj":{"x":1}}'])[0]).toBe('b=true&arr=1&arr=2&obj=%7B%22x%22%3A1%7D');
    expect(run('convert.jsonToml', [''])[0]).toMatch(/^ERR:Input is empty/);
    expect(run('convert.jsonToGo', ['{"same":{"a":1},"Same":{"b":2},"empty":{},"emptyArr":[]}'])[0]).toContain('type Same');
  });
});
