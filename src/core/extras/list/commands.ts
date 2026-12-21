// Command table for Phase 3 bidirectional list conversions (`list.*`).
// Example: `list.toSqlIn` converts lines or comma-separated tokens into `IN ('a', 'b')`.
import { type Command, perText } from '../../command';
import { ok } from '../../result';
import {
  parseListItems,
  quoteForLanguage,
  toCommaJoined,
  toGoSlice,
  toJsonArray,
  toLines,
  toPythonList,
  toPythonTuple,
  toSqlIn,
} from './listConvert';

type ListFormatter = (items: readonly string[], languageId?: string) => string;

function listCommand(id: string, title: string, format: ListFormatter): Command {
  return {
    id: `list.${id}`,
    title,
    group: 'list',
    scope: 'document',
    run: perText((text, ctx) => {
      const parsed = parseListItems(text);
      return parsed.ok ? ok(format(parsed.value, ctx.languageId)) : parsed;
    }),
  };
}

export const LIST_COMMANDS: readonly Command[] = [
  listCommand('toJsonArray', 'List -> JSON array', (items) => toJsonArray(items)),
  listCommand('toGoSlice', 'List -> Go []string', (items) => toGoSlice(items)),
  listCommand('toSqlIn', 'List -> SQL IN (...)', (items) => toSqlIn(items)),
  listCommand('toPythonList', 'List -> Python list', (items, lang) => toPythonList(items, quoteForLanguage(lang))),
  listCommand('toPythonTuple', 'List -> Python tuple', (items, lang) => toPythonTuple(items, quoteForLanguage(lang))),
  listCommand('toCommaJoined', 'List -> comma-joined', (items) => toCommaJoined(items)),
  listCommand('toLines', 'List -> lines', (items) => toLines(items)),
];
