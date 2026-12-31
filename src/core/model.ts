/**
 * Turns flat `id` + `parentId` data into a sound forest (OC-02). Bad data is repaired
 * in the index only; the caller's array is never touched.
 */
import { OrgChartError } from './errors';
import type { OrgNode } from './types';

export interface OrgIndex<T = unknown> {
  byId: Map<string, OrgNode<T>>;
  /** Effective parent after repairs. */
  parentOf: Map<string, string | null>;
  /** Children in data order; leaves have no entry. */
  childrenOf: Map<string, string[]>;
  roots: string[];
  errors: OrgChartError[];
}

/** Cuts every reporting cycle at one node, which becomes a root. */
function breakCycles(parentOf: Map<string, string | null>, errors: OrgChartError[]): void {
  const done = new Set<string>();
  for (const start of parentOf.keys()) {
    const path = new Set<string>();
    let current: string | null = start;
    while (current !== null && !done.has(current) && !path.has(current)) {
      path.add(current);
      current = parentOf.get(current) ?? null;
    }
    if (current !== null && path.has(current)) {
      parentOf.set(current, null);
      errors.push(
        new OrgChartError('CYCLE', `"${current}" is part of a reporting cycle.`, current),
      );
    }
    for (const id of path) done.add(id);
  }
}

/**
 * Indexes the nodes. A repeated id keeps its first occurrence, an unknown parent and a
 * broken cycle turn the node into a root; each problem is listed in `errors`.
 */
export function buildIndex<T>(nodes: readonly OrgNode<T>[]): OrgIndex<T> {
  const byId = new Map<string, OrgNode<T>>();
  const errors: OrgChartError[] = [];
  for (const node of nodes) {
    if (byId.has(node.id)) {
      errors.push(new OrgChartError('DUPLICATE_ID', `Duplicate id "${node.id}".`, node.id));
    } else {
      byId.set(node.id, node);
    }
  }

  const parentOf = new Map<string, string | null>();
  for (const [id, node] of byId) {
    let parent = node.parentId ?? null;
    if (parent !== null && !byId.has(parent)) {
      errors.push(
        new OrgChartError('MISSING_PARENT', `"${id}" reports to unknown id "${parent}".`, id),
      );
      parent = null;
    }
    parentOf.set(id, parent);
  }
  breakCycles(parentOf, errors);

  const roots: string[] = [];
  const childrenOf = new Map<string, string[]>();
  for (const [id, parent] of parentOf) {
    if (parent === null) roots.push(id);
    else {
      const siblings = childrenOf.get(parent);
      if (siblings) siblings.push(id);
      else childrenOf.set(parent, [id]);
    }
  }
  return { byId, parentOf, childrenOf, roots, errors };
}
