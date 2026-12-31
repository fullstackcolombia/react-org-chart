/** Re-parenting a node without ever creating a cycle (OC-02). */
import { buildIndex, type OrgIndex } from './model';
import { getPathToRoot } from './tree';
import type { MoveEvent, OrgNode } from './types';

/**
 * Whether `id` can report to `toParentId` (`null` = become a root). False for unknown
 * ids, for the current parent, and for the node itself or one of its descendants.
 */
export function isValidMove(index: OrgIndex, id: string, toParentId: string | null): boolean {
  if (!index.byId.has(id) || index.parentOf.get(id) === toParentId) return false;
  if (toParentId === null) return true;
  return index.byId.has(toParentId) && !getPathToRoot(index, toParentId).includes(id);
}

/** New data with the node moved, plus the event describing it; `null` if not allowed. */
export function moveNode<T>(
  nodes: readonly OrgNode<T>[],
  id: string,
  toParentId: string | null,
  index: OrgIndex<T> = buildIndex(nodes),
): { nodes: OrgNode<T>[]; move: MoveEvent<T> } | null {
  if (!isValidMove(index, id, toParentId)) return null;
  const node = index.byId.get(id)!;
  const moved = { ...node, parentId: toParentId };
  return {
    nodes: nodes.map((item) => (item === node ? moved : item)),
    move: { node: moved, fromParentId: index.parentOf.get(id) ?? null, toParentId },
  };
}
