/**
 * View math (OC-05). A world point `p` is drawn at `p * scale + (x, y)` in the container.
 */
import type { NodeSize, Point, Rect } from './types';

export interface View extends Point {
  scale: number;
}

export const IDENTITY_VIEW: View = { x: 0, y: 0, scale: 1 };
const MIN_SCALE = 0.1;
const MAX_SCALE = 2.5;
const FIT_PADDING = 24;

export const panBy = (view: View, dx: number, dy: number): View => ({
  ...view,
  x: view.x + dx,
  y: view.y + dy,
});

/**
 * Scales around `anchor` (container coordinates), which keeps showing the same point.
 */
export function zoomAt(view: View, anchor: Point, scale: number): View {
  if (!Number.isFinite(scale) || scale <= 0) return view;
  const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
  const ratio = next / view.scale;
  return {
    x: anchor.x - (anchor.x - view.x) * ratio,
    y: anchor.y - (anchor.y - view.y) * ratio,
    scale: next,
  };
}

/** Zoom factor for a wheel step; clamped so a mouse notch is not a huge jump. */
export function wheelFactor(deltaY: number, deltaMode = 0): number {
  const pixels = deltaMode === 1 ? deltaY * 16 : deltaY;
  return Math.exp(-Math.max(-25, Math.min(25, pixels)) * 0.01);
}

/** Two-finger gesture: the point under the old midpoint follows the new one. */
export function pinchView(view: View, from: [Point, Point], to: [Point, Point]): View {
  const middle = ([a, b]: [Point, Point]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const span = ([a, b]: [Point, Point]) => Math.hypot(a.x - b.x, a.y - b.y);
  const before = middle(from);
  const after = middle(to);
  const ratio = span(from) > 0 ? span(to) / span(from) : 1;
  const zoomed = zoomAt(view, before, view.scale * ratio);
  return panBy(zoomed, after.x - before.x, after.y - before.y);
}

/** Centres a world point, keeping the scale. */
export const centerView = (view: View, point: Point, viewport: NodeSize): View => ({
  x: viewport.width / 2 - point.x * view.scale,
  y: viewport.height / 2 - point.y * view.scale,
  scale: view.scale,
});

/**
 * Shows the whole content centred, never magnified. A chart too large for `MIN_SCALE` would
 * become an invisible line, so it stays at that scale and shows `focus` (the main root).
 */
export function fitView(content: NodeSize, viewport: NodeSize, focus?: Point): View {
  const room = (size: number) => Math.max(1, size - FIT_PADDING * 2);
  const whole = Math.min(
    1,
    room(viewport.width) / Math.max(1, content.width),
    room(viewport.height) / Math.max(1, content.height),
  );
  const scale = Math.max(MIN_SCALE, whole);
  const place = (size: number, available: number, target = size / 2) => {
    const spare = available - size * scale;
    if (spare >= 0) return spare / 2;
    // Centres the target without leaving an empty band past the edge of the chart.
    const centred = available / 2 - target * scale;
    return Math.min(FIT_PADDING, Math.max(spare - FIT_PADDING, centred));
  };
  return {
    x: place(content.width, viewport.width, focus?.x),
    y: place(content.height, viewport.height, focus?.y),
    scale,
  };
}

/** Keeps the same point in the middle after the container changes size. */
export const resizeView = (view: View, from: NodeSize, to: NodeSize): View =>
  panBy(view, (to.width - from.width) / 2, (to.height - from.height) / 2);

/** Compensates a world point that moved from `before` to `after`, so it stays on screen. */
export const holdPoint = (view: View, before: Point, after: Point): View =>
  panBy(view, (before.x - after.x) * view.scale, (before.y - after.y) * view.scale);

/** Smallest pan that brings a world box on screen; the same view if it already is. */
export function revealRect(view: View, box: Rect, viewport: NodeSize, margin = 24): View {
  const shift = (start: number, size: number, room: number) => {
    const low = margin - start;
    const high = room - margin - start - size;
    // A box larger than the screen shows its beginning.
    if (low > high || low > 0) return Math.max(0, low);
    return Math.min(0, high);
  };
  const dx = shift(view.x + box.x * view.scale, box.width * view.scale, viewport.width);
  const dy = shift(view.y + box.y * view.scale, box.height * view.scale, viewport.height);
  return dx === 0 && dy === 0 ? view : panBy(view, dx, dy);
}
