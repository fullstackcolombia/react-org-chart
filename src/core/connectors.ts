/** SVG path data for an edge; reused on screen and in the export. */
import type { Edge } from './layout';
import type { ConnectorStyle, Point } from './types';

const at = ({ x, y }: Point) => `${x} ${y}`;

/**
 * `step` follows the elbow route. `curve` and `straight` only apply to `tree` edges:
 * inside a leaf column they would cross the cards above.
 */
export function connectorPath(edge: Edge, style: ConnectorStyle = 'step'): string {
  const [start, ...rest] = edge.points as [Point, ...Point[]];
  const end = rest[rest.length - 1]!;
  if (edge.kind === 'tree' && style === 'straight') return `M ${at(start)} L ${at(end)}`;
  if (edge.kind === 'tree' && style === 'curve')
    return `M ${at(start)} C ${rest.map(at).join(', ')}`;
  return `M ${at(start)} L ${rest.map(at).join(' L ')}`;
}
