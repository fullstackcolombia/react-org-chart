/** Keyboard navigation over a layout (OC-09). */
import type { Layout } from './layout';
import type { OrgIndex } from './model';
import type { Orientation } from './types';

export type Direction = 'parent' | 'child' | 'prev' | 'next';

const KEYS: Record<Orientation, [parent: string, child: string, prev: string, next: string]> = {
  top: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'],
  bottom: ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'],
  left: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'],
  right: ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'],
};

/** What an arrow key means: it points where the node is drawn. */
export function arrowDirection(key: string, orientation: Orientation): Direction | null {
  const at = KEYS[orientation].indexOf(key);
  return at < 0 ? null : (['parent', 'child', 'prev', 'next'] as const)[at]!;
}

/** Where a key press starts from. */
export interface Place {
  layout: Layout;
  index: OrgIndex;
  orientation: Orientation;
}

/** Whether two nodes belong to the same compact column: only there do siblings line up. */
function sameColumn({ layout, index, orientation }: Place, a: string, b: string): boolean {
  const axis = orientation === 'top' || orientation === 'bottom' ? 'x' : 'y';
  return (
    index.parentOf.get(a) === index.parentOf.get(b) &&
    layout.nodes.get(a)?.[axis] === layout.nodes.get(b)?.[axis]
  );
}

/** Previous or next node inside a compact column; `null` outside one or at its ends. */
export function columnNeighbor(place: Place, id: string, step: 1 | -1): string | null {
  const parent = place.index.parentOf.get(id);
  if (parent == null) return null;
  const siblings = place.index.childrenOf.get(parent)!;
  const next = siblings[siblings.indexOf(id) + step];
  return next !== undefined && sameColumn(place, id, next) ? next : null;
}

/**
 * Previous or next visible node of the same level: siblings first, then cousins. The rest
 * of a compact column is skipped, since it is drawn along the other axis.
 */
export function levelNeighbor(place: Place, id: string, step: 1 | -1): string | null {
  const depth = place.layout.nodes.get(id)?.depth;
  const level = [...place.layout.nodes.values()].filter((node) => node.depth === depth);
  let at = level.findIndex((node) => node.id === id) + step;
  while (level[at] && sameColumn(place, id, level[at]!.id)) at += step;
  return level[at]?.id ?? null;
}

/** Next id accepted by `allowed`, walking `order` from `from`; `null` when none is left. */
export function stepThrough(
  order: readonly string[],
  from: string | null,
  step: 1 | -1,
  allowed: (id: string) => boolean,
): string | null {
  let at = from === null ? -1 : order.indexOf(from);
  if (at < 0) at = step === 1 ? -1 : order.length;
  for (let i = at + step; i >= 0 && i < order.length; i += step) {
    if (allowed(order[i]!)) return order[i]!;
  }
  return null;
}
