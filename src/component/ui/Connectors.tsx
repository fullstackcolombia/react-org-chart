/** Lines between cards, drawn behind them. Decorative for assistive technology. */
import { memo } from 'react';
import { connectorPath } from '../../core/connectors';
import type { Edge } from '../../core/layout';
import type { ConnectorStyle, NodeSize } from '../../core/types';

interface ConnectorsProps extends NodeSize {
  edges: Edge[];
  connector: ConnectorStyle;
  /** Selected node and its ancestors. */
  path: ReadonlySet<string>;
}

export const Connectors = memo(function Connectors(props: ConnectorsProps) {
  const { width, height, edges, connector, path } = props;
  // Highlighted lines go last, so shared stretches show the highlight.
  const ordered = [...edges].sort(
    (a, b) => Number(path.has(a.childId)) - Number(path.has(b.childId)),
  );
  return (
    <svg className="roc-lines" width={width} height={height} aria-hidden="true" focusable="false">
      {ordered.map((edge) => (
        <path
          key={edge.childId}
          className={path.has(edge.childId) ? 'roc-line-active' : undefined}
          d={connectorPath(edge, connector)}
        />
      ))}
    </svg>
  );
});
