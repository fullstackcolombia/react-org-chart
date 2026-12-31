/** Iterative traversals of an `OrgIndex`; none recurses, so any depth is safe. */
import type { OrgIndex } from './model';

/** Every id, parents before children, siblings in data order. */
export function preorderIds(index: OrgIndex): string[] {
  const result: string[] = [];
  const stack = [...index.roots].reverse();
  let id: string | undefined;
  while ((id = stack.pop()) !== undefined) {
    result.push(id);
    const children = index.childrenOf.get(id) ?? [];
    for (let i = children.length - 1; i >= 0; i--) stack.push(children[i]!);
  }
  return result;
}

/** `[id, parent, ..., root]`, or an empty list for an unknown id. */
export function getPathToRoot(index: OrgIndex, id: string): string[] {
  const path: string[] = [];
  let current: string | null = index.byId.has(id) ? id : null;
  while (current !== null) {
    path.push(current);
    current = index.parentOf.get(current) ?? null;
  }
  return path;
}

/** Number of descendants of every node, in one linear pass. */
export function countDescendants(index: OrgIndex): Map<string, number> {
  const ids = preorderIds(index);
  const counts = new Map<string, number>();
  for (let i = ids.length - 1; i >= 0; i--) {
    const id = ids[i]!;
    let total = 0;
    for (const child of index.childrenOf.get(id) ?? []) total += 1 + counts.get(child)!;
    counts.set(id, total);
  }
  return counts;
}
