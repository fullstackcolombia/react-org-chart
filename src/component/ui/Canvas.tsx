/** The transformed surface: lines behind, mounted treeitems in front. */
import type { Edge, Layout, PlacedNode } from '../../core/layout';
import type { OrgIndex } from '../../core/model';
import type { ConnectorStyle } from '../../core/types';
import type { View } from '../../core/view';
import type { Texts } from '../labels';
import type { OrgChartProps } from '../types';
import { Connectors } from './Connectors';
import { NodeItem } from './NodeItem';

interface CanvasProps<T> {
  view: View;
  layout: Layout;
  nodes: PlacedNode[];
  edges: Edge[];
  connector: ConnectorStyle;
  index: OrgIndex<T>;
  descendants: Map<string, number>;
  positions: Map<string, { position: number; size: number }>;
  collapsed: ReadonlySet<string>;
  selected: string | null;
  path: ReadonlySet<string>;
  matched: ReadonlySet<string>;
  focused: string | null;
  source: string | undefined;
  target: string | null | undefined;
  targetValid: boolean;
  renderNode: OrgChartProps<T>['renderNode'];
  labels: Texts;
  onToggle: (id: string) => void;
}

export function Canvas<T>(props: CanvasProps<T>) {
  const { view, layout, index, labels } = props;
  return (
    <div
      role="tree"
      aria-label={labels.chart}
      className="roc-canvas"
      style={{
        width: layout.width,
        height: layout.height,
        transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
      }}
    >
      <Connectors
        width={layout.width}
        height={layout.height}
        edges={props.edges}
        connector={props.connector}
        path={props.path}
      />
      {props.nodes.map(({ id, depth, x, y, width, height }) => {
        const childCount = index.childrenOf.get(id)?.length ?? 0;
        const { position, size } = props.positions.get(id)!;
        return (
          <NodeItem<T>
            key={id}
            node={index.byId.get(id)!}
            depth={depth}
            x={x}
            y={y}
            width={width}
            height={height}
            position={position}
            setSize={size}
            childCount={childCount}
            descendantCount={props.descendants.get(id) ?? 0}
            collapsed={childCount > 0 && props.collapsed.has(id)}
            selected={id === props.selected}
            matched={props.matched.has(id)}
            onPath={props.path.has(id)}
            tabbable={id === props.focused}
            source={id === props.source}
            drop={id === props.target ? (props.targetValid ? 'valid' : 'invalid') : undefined}
            renderNode={props.renderNode}
            labels={labels}
            onToggle={props.onToggle}
          />
        );
      })}
    </div>
  );
}
