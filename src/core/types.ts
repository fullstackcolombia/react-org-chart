/** Data and geometry types shared by the core and the component. */

export interface OrgNode<T = unknown> {
  id: string;
  /** `null` marks a root; several roots are allowed. */
  parentId: string | null;
  /** Also the accessible name and the text that is searched. */
  name: string;
  title?: string;
  /** Area or branch. */
  tag?: string;
  /** Without an image the initials are shown. */
  image?: string;
  /** Accent colour. */
  color?: string;
  /** Custom data for `renderNode`. */
  data?: T;
}

/** Side of the chart where the root sits. */
export type Orientation = 'top' | 'bottom' | 'left' | 'right';

export type ConnectorStyle = 'step' | 'curve' | 'straight';

export interface NodeSize {
  width: number;
  height: number;
}

export interface NodeState {
  depth: number;
  childCount: number;
  descendantCount: number;
  collapsed: boolean;
  selected: boolean;
  matched: boolean;
}

export interface MoveEvent<T = unknown> {
  node: OrgNode<T>;
  fromParentId: string | null;
  toParentId: string | null;
}

export interface Point {
  x: number;
  y: number;
}

export interface Rect extends Point, NodeSize {}
