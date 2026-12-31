/** Which subtrees are folded (OC-06). */
import type { OrgIndex } from './model';
import { getPathToRoot, preorderIds } from './tree';

/**
 * Ids to fold so that only `levels` levels below the roots stay open: 0 shows the roots
 * alone, 1 the roots and their direct reports.
 */
export function idsBeyondDepth(index: OrgIndex, levels: number): string[] {
  const depth = new Map<string, number>();
  const result: string[] = [];
  for (const id of preorderIds(index)) {
    const parent = index.parentOf.get(id) ?? null;
    const own = parent === null ? 0 : depth.get(parent)! + 1;
    depth.set(id, own);
    if (own >= levels && index.childrenOf.has(id)) result.push(id);
  }
  return result;
}

/** Ancestors of the given nodes: what has to be open for them to show. */
export function ancestorIds(index: OrgIndex, ids: readonly string[]): Set<string> {
  const result = new Set<string>();
  for (const id of ids) {
    let parent = index.parentOf.get(id) ?? null;
    // Stops at a known ancestor, so many matches stay linear.
    while (parent !== null && !result.has(parent)) {
      result.add(parent);
      parent = index.parentOf.get(parent) ?? null;
    }
  }
  return result;
}

/** The node and its chain of command, as a set. */
export const pathSet = (index: OrgIndex, id: string | null): Set<string> =>
  new Set(id === null ? [] : getPathToRoot(index, id));
