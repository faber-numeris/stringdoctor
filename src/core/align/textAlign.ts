// Aligns text lines left/center/right to the widest line, and aligns carets in a column.
// Example: alignLines('a\nbbb', 'right') -> '  a\nbbb'; alignAtCaret pads so every key starts at the same column.
// Edge cases: widths are display widths (tabs expanded, wide chars counted twice); padding is spaces only.
import type { KeyRange } from '../command';
import { displayWidth, padToWidth, visualColumn } from '../text/width';
import type { CellAlignment } from './table';

export function alignLines(text: string, alignment: CellAlignment): string {
  const lines = text.split('\n').map((line) => line.trim());
  const widest = Math.max(0, ...lines.map(displayWidth));
  return lines.map((line) => padToWidth(line, widest, alignment).trimEnd()).join('\n');
}

export interface CaretAlignOptions {
  readonly tabSize: number;
}

export function alignAtKeys(lines: readonly string[], keys: readonly KeyRange[], options: CaretAlignOptions): string[] {
  const columns = lines.map((line, index) => visualColumn(line.slice(0, keys[index]?.start ?? 0), options.tabSize));
  const target = Math.max(0, ...columns);
  return lines.map((line, index) => {
    const start = keys[index]?.start ?? 0;
    return line.slice(0, start) + ' '.repeat(target - (columns[index] ?? 0)) + line.slice(start);
  });
}
