/** The `nodeSize` prop turned into a size for any node, with a safe default. */
import type { NodeSize, OrgNode } from './types';

const DEFAULT_SIZE: NodeSize = { width: 220, height: 88 };

const positive = (value: number | undefined, fallback: number) =>
  value !== undefined && Number.isFinite(value) && value > 0 ? value : fallback;

export function sizeGetter<T>(
  nodeSize: NodeSize | ((node: OrgNode<T>) => NodeSize) | undefined,
): (node: OrgNode) => NodeSize {
  return (node) => {
    const size = typeof nodeSize === 'function' ? nodeSize(node as OrgNode<T>) : nodeSize;
    return {
      width: positive(size?.width, DEFAULT_SIZE.width),
      height: positive(size?.height, DEFAULT_SIZE.height),
    };
  };
}
