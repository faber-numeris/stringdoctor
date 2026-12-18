// Unit and round-trip tests for Phase 3 bidirectional list conversions (`list.*`).
import { describe, expect, it } from 'vitest';
import { LIST_COMMANDS } from '../../../src/core/extras/list/commands';
import { createRunner, makeContext } from '../../helpers';

function runWithLang(id: string, text: string, languageId?: string): string {
  const ctx = languageId === undefined ? makeContext() : { ...makeContext(), languageId };
  return createRunner(LIST_COMMANDS, ctx)(id, [text])[0] ?? '';
}

describe('list conversion forward and reverse', () => {
  it('converts lines to JSON array, Go slice, SQL IN, Python list/tuple, comma-joined and back', () => {
    const lines = 'alpha\nbeta\ngamma';
    const json = runWithLang('list.toJsonArray', lines);
    const goSlice = runWithLang('list.toGoSlice', json);
    const sqlIn = runWithLang('list.toSqlIn', goSlice);
    const pyList = runWithLang('list.toPythonList', sqlIn, 'python');
    const pyTuple = runWithLang('list.toPythonTuple', pyList, 'python');
    const comma = runWithLang('list.toCommaJoined', pyTuple);
    const back = runWithLang('list.toLines', comma);

    expect(json).toBe('["alpha","beta","gamma"]');
    expect(goSlice).toBe('[]string{"alpha", "beta", "gamma"}');
    expect(sqlIn).toBe("IN ('alpha', 'beta', 'gamma')");
    expect(pyList).toBe("['alpha', 'beta', 'gamma']");
    expect(pyTuple).toBe("('alpha', 'beta', 'gamma')");
    expect(comma).toBe('alpha, beta, gamma');
    expect(back).toBe(lines);
  });

  it('escapes and unescapes SQL single quotes and Go/Python special characters', () => {
    const sql = runWithLang('list.toSqlIn', "O'Reilly\nback\\slash");
    expect(sql).toBe("IN ('O''Reilly', 'back\\slash')");
    expect(runWithLang('list.toLines', sql)).toBe("O'Reilly\nback\\slash");

    const goSlice = runWithLang('list.toGoSlice', 'say "hi"\nnext');
    expect(goSlice).toBe('[]string{"say \\"hi\\"", "next"}');
    expect(runWithLang('list.toLines', goSlice)).toBe('say "hi"\nnext');
  });

  it('chooses default quote style from languageId and handles single-item tuples & whitespace', () => {
    expect(runWithLang('list.toPythonList', 'one two', 'python')).toBe("['one', 'two']");
    expect(runWithLang('list.toPythonList', 'one two', 'go')).toBe('["one", "two"]');
    expect(runWithLang('list.toPythonList', 'one two')).toBe('["one", "two"]');
    expect(runWithLang('list.toPythonTuple', 'solo', 'python')).toBe("('solo',)");
    expect(runWithLang('list.toJsonArray', '   ')).toBe('[]');
  });

  it('returns clear errors on malformed quoted lists without throwing', () => {
    expect(runWithLang('list.toLines', "['unterminated]")).toMatch(/^ERR:Unterminated/);
    expect(runWithLang('list.toLines', "['a' 'b']")).toMatch(/^ERR:Expected ','/);
    expect(runWithLang('list.toLines', '(1, 2)')).toMatch(/^ERR:Expected quoted/);
    expect(runWithLang('list.toLines', "['unclosed")).toMatch(/^ERR:Could not parse/);
    expect(runWithLang('list.toLines', '{invalid}')).toMatch(/^ERR:Could not parse/);
    expect(runWithLang('list.toLines', '["a", 123, true]')).toBe('a\n123\ntrue');
    expect(runWithLang('list.toLines', '"alpha", \'beta\', gamma')).toBe('alpha\nbeta\ngamma');
  });
});
