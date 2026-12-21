// Hierarchical sort: sorts siblings by indentation level; children travel with their parent.
// Example: ['b','  y','  x','a'] -> ['a','b','  x','  y'].
// Edge cases: blank lines stick to the previous line's subtree; stable at every level.
import type { Comparator } from './comparators';
import { sortBy } from './sortBy';

interface TreeNode {
  readonly line: string;
  readonly indent: number;
  readonly children: TreeNode[];
}

function indentOf(line: string): number {
  return line.length - line.trimStart().length;
}

/** Blank lines get a deeper indent than the previous content so they attach to it. */
function indentFor(line: string, lastIndent: number): number {
  return line.trim() === '' ? lastIndent + 1 : indentOf(line);
}

function popSiblingsAndDeeper(stack: TreeNode[], indent: number): void {
  while ((stack.at(-1)?.indent ?? -1) >= indent) {stack.pop();}
}

function buildForest(lines: readonly string[]): TreeNode[] {
  const roots: TreeNode[] = [];
  const stack: TreeNode[] = [];
  let lastIndent = -1;
  for (const line of lines) {
    const indent = indentFor(line, lastIndent);
    popSiblingsAndDeeper(stack, indent);
    const node: TreeNode = { line, indent, children: [] };
    (stack.at(-1)?.children ?? roots).push(node);
    stack.push(node);
    if (line.trim() !== '') {lastIndent = indent;}
  }
  return roots;
}

function flatten(nodes: readonly TreeNode[], compare: Comparator): string[] {
  const sorted = sortBy(nodes, (node) => node.line.trim(), compare);
  return sorted.flatMap((node) => [node.line, ...flatten(node.children, compare)]);
}

export function sortHierarchically(lines: readonly string[], compare: Comparator): string[] {
  return flatten(buildForest(lines), compare);
}
