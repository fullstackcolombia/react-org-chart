/** Keeps a raster export within what a browser canvas can hold. */
import type { NodeSize } from '../types';

const MAX_CANVAS_SIDE = 16_384;

/** `scale`, lowered as needed so neither side nor the area exceeds the limits. */
export function safeScale(size: NodeSize, scale: number, maxArea: number): number {
  const wanted = Number.isFinite(scale) && scale > 0 ? scale : 2;
  return Math.min(
    wanted,
    MAX_CANVAS_SIDE / size.width,
    MAX_CANVAS_SIDE / size.height,
    Math.sqrt(maxArea / (size.width * size.height)),
  );
}
