/** Converts nested data into the flat list the chart consumes (OC-02). */
import type { OrgNode } from './types';

/**
 * Flattens nested objects, parents first. An object met twice (shared or self-referencing)
 * is emitted again, so it gets reported as a duplicate id, but it is not expanded again.
 */
export function fromTree<S, T = unknown>(
  roots: S[],
  map: {
    node: (item: S) => Omit<OrgNode<T>, 'parentId'>;
    children: (item: S) => S[] | undefined;
  },
): OrgNode<T>[] {
  const result: OrgNode<T>[] = [];
  const seen = new Set<S>();
  const stack: { item: S; parentId: string | null }[] = [];
  const push = (items: S[], parentId: string | null) => {
    for (let i = items.length - 1; i >= 0; i--) stack.push({ item: items[i]!, parentId });
  };

  push(roots, null);
  let entry: (typeof stack)[number] | undefined;
  while ((entry = stack.pop())) {
    const node: OrgNode<T> = { ...map.node(entry.item), parentId: entry.parentId };
    result.push(node);
    if (seen.has(entry.item)) continue;
    seen.add(entry.item);
    push(map.children(entry.item) ?? [], node.id);
  }
  return result;
}
