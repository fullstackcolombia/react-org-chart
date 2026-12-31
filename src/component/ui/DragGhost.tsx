/** Copy of the dragged card that follows the pointer; its position is set by the drag hook. */
import type { ReactNode, Ref } from 'react';
import type { NodeState, OrgNode } from '../../core/types';
import type { useOrgModel } from '../hooks/useOrgModel';
import { NodeCard } from './NodeCard';

interface DragGhostProps<T> {
  /** Not `ref`: React 18 does not pass it to function components. */
  ghostRef: Ref<HTMLDivElement>;
  id: string;
  model: ReturnType<typeof useOrgModel<T>>;
  selected: string | null;
  matched: ReadonlySet<string>;
  renderNode: ((node: OrgNode<T>, state: NodeState) => ReactNode) | undefined;
}

export function DragGhost<T>(props: DragGhostProps<T>) {
  const { ghostRef, id, model, renderNode } = props;
  const box = model.layout.nodes.get(id);
  if (!box) return null;
  const node = model.index.byId.get(id)!;
  return (
    <div
      ref={ghostRef}
      className="roc-ghost"
      style={{ width: box.width, height: box.height }}
      aria-hidden="true"
    >
      {renderNode ? (
        renderNode(node, {
          depth: box.depth,
          childCount: model.index.childrenOf.get(id)?.length ?? 0,
          descendantCount: model.descendants.get(id) ?? 0,
          collapsed: model.collapsed.has(id),
          selected: id === props.selected,
          matched: props.matched.has(id),
        })
      ) : (
        <NodeCard node={node} />
      )}
    </div>
  );
}
