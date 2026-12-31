/** Drop targets, move permission and edge auto-scroll, all by geometry (OC-08). */
import type { Layout } from './layout';
import type { OrgIndex } from './model';
import { isValidMove } from './move';
import type { MoveEvent, NodeSize, Point } from './types';

export type CanMove<T> = ((move: MoveEvent<T>) => boolean) | undefined;

/** The node drawn at a world point, mounted or not. */
export function findNodeAt(layout: Layout, { x, y }: Point): string | null {
  for (const node of layout.nodes.values()) {
    if (x >= node.x && x <= node.x + node.width && y >= node.y && y <= node.y + node.height) {
      return node.id;
    }
  }
  return null;
}

/** Whether the move creates no cycle, changes something and the host allows it. */
export function canDrop<T>(
  index: OrgIndex<T>,
  id: string,
  toParentId: string | null,
  canMove: CanMove<T>,
): boolean {
  if (!isValidMove(index, id, toParentId)) return false;
  if (!canMove) return true;
  const node = { ...index.byId.get(id)!, parentId: toParentId };
  return canMove({ node, fromParentId: index.parentOf.get(id) ?? null, toParentId });
}

const EDGE = 48;
const SPEED = 14;

/** Pixels per frame to pan while dragging near a border; faster the closer it is. */
export function edgeVelocity(point: Point, viewport: NodeSize): Point {
  const axis = (position: number, size: number) => {
    const push = (distance: number) => Math.min(1, Math.max(0, (EDGE - distance) / EDGE)) * SPEED;
    return push(position) - push(size - position);
  };
  return { x: axis(point.x, viewport.width), y: axis(point.y, viewport.height) };
}
