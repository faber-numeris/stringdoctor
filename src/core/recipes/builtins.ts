// Built-in example recipes shipped with StringDoctor v1.1.0+.
// Example: BUILTIN_RECIPES[0] cleans, dedupes, sorts and comma-joins an ID list.
import type { Recipe } from './types';

export const BUILTIN_RECIPES: readonly Recipe[] = [
  {
    id: 'builtin.clean-ids',
    title: 'Clean ID list',
    steps: [
      { op: 'filter.trim' },
      { op: 'filter.removeEmptyLines' },
      { op: 'filter.removeDuplicates' },
      { op: 'sort.caseInsensitiveAsc' },
      { op: 'filter.joinByDelimiter', args: { delimiter: ',' } },
    ],
  },
  {
    id: 'builtin.sorted-unique-lines',
    title: 'Sorted unique lines',
    steps: [
      { op: 'filter.trim' },
      { op: 'filter.removeEmptyLines' },
      { op: 'filter.removeDuplicates' },
      { op: 'sort.caseInsensitiveAsc' },
    ],
  },
  {
    id: 'builtin.sql-in-list',
    title: 'SQL IN-list from lines',
    steps: [
      { op: 'filter.trim' },
      { op: 'filter.removeEmptyLines' },
      { op: 'escape.sql' },
      { op: 'filter.joinByDelimiter', args: { delimiter: "', '" } },
      { op: 'misc.wrap', args: { prefix: "('", suffix: "')" } },
    ],
  },
  {
    id: 'builtin.json-pretty-to-minified',
    title: 'JSON pretty to minified',
    steps: [
      { op: 'filter.trim' },
      { op: 'filter.minifyJson' },
    ],
  },
  {
    id: 'builtin.slugify',
    title: 'Slugify',
    steps: [
      { op: 'filter.trim' },
      { op: 'escape.diacriticsToAscii' },
      { op: 'case.toKebab' },
    ],
  },
];
