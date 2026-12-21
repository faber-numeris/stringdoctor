// Formats separated text as an aligned table, optionally sorted by a column.
// Example: formatTable('a,bbb\ncc,d', opts) -> 'a , bbb\ncc, d' style columns (left aligned by default).
// Edge cases: quoted CSV fields keep embedded separators; rows with fewer cells are padded with empty cells.
import { sortBy } from '../sort/sortBy';
import type { Comparator } from '../sort/comparators';
import { displayWidth, padToWidth } from '../text/width';

export type CellAlignment = 'left' | 'right' | 'center';

export interface TableOptions {
  readonly separator: string;
  readonly alignment: CellAlignment;
  /** 1-based column to sort rows by, or undefined for no sorting. */
  readonly sortColumn: number | undefined;
  readonly compare: Comparator;
}

const WHITESPACE_RUN = /\s+/u;

export function splitFields(line: string, separator: string): string[] {
  if (separator === ' ') {return line.trim().split(WHITESPACE_RUN);}
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line.charAt(index);
    if (char === '"') {inQuotes = !inQuotes;}
    const isSeparator = !inQuotes && line.startsWith(separator, index);
    if (isSeparator) {
      fields.push(current.trim());
      current = '';
      index += separator.length - 1;
    } else {
      current += char;
    }
  }
  fields.push(current.trim());
  return fields;
}

function columnWidths(rows: readonly (readonly string[])[]): number[] {
  const count = Math.max(0, ...rows.map((row) => row.length));
  return Array.from({ length: count }, (_, column) => Math.max(0, ...rows.map((row) => displayWidth(row[column] ?? ''))));
}

function joiner(separator: string): string {
  return separator === ' ' || separator === '\t' ? ' ' : `${separator} `;
}

function sortRows(rows: readonly (readonly string[])[], options: TableOptions): (readonly string[])[] {
  const column = options.sortColumn;
  if (column === undefined) {return [...rows];}
  return sortBy(rows, (row) => row[column - 1] ?? '', options.compare);
}

export function formatTable(text: string, options: TableOptions): string {
  const rows = text.split('\n').map((line) => splitFields(line, options.separator));
  const sorted = sortRows(rows, options);
  const widths = columnWidths(sorted);
  const glue = joiner(options.separator);
  return sorted
    .map((row) => widths.slice(0, row.length).map((width, column) => padToWidth(row[column] ?? '', width, options.alignment)).join(glue).trimEnd())
    .join('\n');
}
