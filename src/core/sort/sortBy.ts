// Decorate-sort-undecorate: keys are computed once per item, never inside the comparator.
// Example: sortBy(['bb','a'], (s) => s.length, (a,b) => a-b) -> ['a','bb'].
// Edge cases: stable (ties keep input order) and non-mutating.
interface Decorated<Item, Key> {
  readonly item: Item;
  readonly key: Key;
  readonly index: number;
}

export function sortBy<Item, Key>(
  items: readonly Item[],
  keyOf: (item: Item) => Key,
  compareKeys: (left: Key, right: Key) => number,
): Item[] {
  const decorated: Decorated<Item, Key>[] = items.map((item, index) => ({ item, key: keyOf(item), index }));
  decorated.sort((left, right) => compareKeys(left.key, right.key) || left.index - right.index);
  return decorated.map((entry) => entry.item);
}
