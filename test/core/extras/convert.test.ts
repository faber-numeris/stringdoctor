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
    expect(run('convert.jsonCsv', ['[1, 2]'])[0]).toMatch(/^ERR:Every array element/);
    expect(run('convert.queryJson', ['%ZZ'])[0]).toMatch(/^ERR:Invalid percent/);
    expect(run('convert.curlFetch', ['wget https://a.b'])[0]).toMatch(/^ERR:Could not parse/);
    expect(run('convert.curlToGoHttp', ['curl -X GET'])[0]).toMatch(/^ERR:Could not find URL/);
    expect(run('convert.envJson', ['NOT_AN_ENV_LINE'])[0]).toMatch(/^ERR:Invalid \.env/);
  });
});
