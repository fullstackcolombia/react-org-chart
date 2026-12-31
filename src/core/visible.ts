/** Which part of a layout has to be in the DOM (OC-10). */
import type { Edge, Layout } from './layout';
import type { NodeSize, Rect } from './types';
import type { View } from './view';

/** Nodes drawn before the container can be measured (server rendering). */
const UNMEASURED_LIMIT = 100;

const contains = (outer: Rect, inner: Rect) =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.width <= outer.x + outer.width &&
  inner.y + inner.height <= outer.y + outer.height;

const intersects = (a: Rect, b: Rect) =>
  a.x <= b.x + b.width && b.x <= a.x + a.width && a.y <= b.y + b.height && b.y <= a.y + a.height;

/**
 * The world area to draw: the screen plus half of it on every side. The previous window is
 * kept while the screen stays inside it (and it is not far too big), so small pans and
 * zooms do not change what is mounted.
 */
export function renderWindow(previous: Rect | null, view: View, size: NodeSize): Rect {
  const width = size.width / view.scale;
  const height = size.height / view.scale;
  const screen = { x: -view.x / view.scale, y: -view.y / view.scale, width, height };
  if (
    previous &&
    contains(previous, screen) &&
    previous.width <= width * 3 &&
    previous.height <= height * 3
  ) {
    return previous;
  }
  return {
    x: screen.x - width / 2,
    y: screen.y - height / 2,
    width: width * 2,
    height: height * 2,
  };
}

/** Box around an edge, so lines crossing the screen with both ends outside are kept. */
function edgeBox({ points }: Edge): Rect {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { x, y } of points) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Ids and edges inside `window`; without one, the shallowest nodes up to the limit. */
export function cull(layout: Layout, window: Rect | null): { ids: Set<string>; edges: Edge[] } {
  const nodes = [...layout.nodes.values()];
  if (!window) {
    const first = nodes.sort((a, b) => a.depth - b.depth).slice(0, UNMEASURED_LIMIT);
    const ids = new Set(first.map((node) => node.id));
    return { ids, edges: layout.edges.filter((edge) => ids.has(edge.childId)) };
  }
  return {
    ids: new Set(nodes.filter((node) => intersects(node, window)).map((node) => node.id)),
    edges: layout.edges.filter((edge) => intersects(edgeBox(edge), window)),
  };
}
