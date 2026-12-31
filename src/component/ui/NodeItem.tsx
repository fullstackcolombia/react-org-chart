/** One treeitem. Memoised on plain values, so moving the view never redraws it. */
import { memo, type ReactNode } from 'react';
import type { NodeState, OrgNode } from '../../core/types';
import type { Texts } from '../labels';
import { NodeCard } from './NodeCard';
import { ToggleButton } from './ToggleButton';

export interface NodeItemProps<T> extends NodeState {
  node: OrgNode<T>;
  x: number;
  y: number;
  width: number;
  height: number;
  position: number;
  setSize: number;
  onPath: boolean;
  tabbable: boolean;
  source: boolean;
  drop: 'valid' | 'invalid' | undefined;
  renderNode: ((node: OrgNode<T>, state: NodeState) => ReactNode) | undefined;
  labels: Texts;
  onToggle: (id: string) => void;
}

function Item<T>(props: NodeItemProps<T>) {
  const { node, depth, childCount, descendantCount, collapsed, selected, matched } = props;
  const state = { depth, childCount, descendantCount, collapsed, selected, matched };
  return (
    <div
      role="treeitem"
      className="roc-node"
      data-roc-id={node.id}
      tabIndex={props.tabbable ? 0 : -1}
      aria-label={[node.name, node.title, node.tag].filter(Boolean).join(', ')}
      aria-level={depth + 1}
      aria-setsize={props.setSize}
      aria-posinset={props.position}
      aria-expanded={childCount > 0 ? !collapsed : undefined}
      aria-selected={selected}
      data-selected={selected || undefined}
      data-path={props.onPath || undefined}
      data-matched={matched || undefined}
      data-source={props.source || undefined}
      data-drop={props.drop}
      style={{ left: props.x, top: props.y, width: props.width, height: props.height }}
    >
      {props.renderNode ? props.renderNode(node, state) : <NodeCard node={node} />}
      {childCount > 0 && (
        <ToggleButton
          id={node.id}
          name={node.name}
          collapsed={collapsed}
          hidden={descendantCount}
          labels={props.labels}
          onToggle={props.onToggle}
        />
      )}
    </div>
  );
}

export const NodeItem = memo(Item) as unknown as typeof Item;
