/** Nodes and edges to mount for the current view (OC-10). */
import { useMemo, useState } from 'react';
import type { Layout, PlacedNode } from '../../core/layout';
import type { NodeSize, Rect } from '../../core/types';
import type { View } from '../../core/view';
import { cull, renderWindow } from '../../core/visible';

/** `pinned` nodes (focused, dragged, drop target) are mounted even off screen. */
export function useVisible(
  layout: Layout,
  view: View,
  size: NodeSize | null,
  pinned: (string | null | undefined)[],
) {
  const [area, setArea] = useState<Rect | null>(null);
  const next = size ? renderWindow(area, view, size) : null;
  if (next !== area) setArea(next);

  const inside = useMemo(() => cull(layout, next), [layout, next]);
  const [first, second, third] = pinned;
  const nodes = useMemo(() => {
    const extra = new Set([first, second, third]);
    const result: PlacedNode[] = [];
    // Filtering the layout keeps the DOM in preorder.
    for (const node of layout.nodes.values()) {
      if (inside.ids.has(node.id) || extra.has(node.id)) result.push(node);
    }
    return result;
  }, [layout, inside, first, second, third]);

  return { nodes, edges: inside.edges };
}
