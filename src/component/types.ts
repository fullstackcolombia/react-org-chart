/** Public types of `<OrgChart>`. */
import type { CSSProperties, ReactNode, Ref } from 'react';
import type { OrgChartError } from '../core/errors';
import type { Labels, Locale } from './labels';
import type {
  ConnectorStyle,
  MoveEvent,
  NodeSize,
  NodeState,
  Orientation,
  OrgNode,
} from '../core/types';

export interface ExportOptions {
  /** Default `image/png`. */
  type?: 'image/png' | 'image/svg+xml';
  /** Pixel density of the PNG, 2 by default; lowered if the canvas would be too large. */
  scale?: number;
  /** Default: the background of the theme. `null` is transparent. */
  background?: string | null;
  /** Also exports the folded branches. */
  includeCollapsed?: boolean;
}

export interface OrgChartHandle {
  /** Shows the whole chart, never magnified. */
  fit(): void;
  zoomTo(scale: number): void;
  /** Centres a node, unfolding its ancestors if needed. */
  centerOn(id: string): void;
  expandAll(): void;
  collapseAll(): void;
  /** Highlights and reveals the matches, centres the first; blank text clears. */
  search(text: string): string[];
  /**
   * Image of the whole chart with the standard card (`renderNode` is not copied).
   * Photos blocked by CORS become initials; an empty chart gives a blank image.
   * Rejects with `OrgChartError` `EXPORT_FAILED`.
   */
  toBlob(options?: ExportOptions): Promise<Blob>;
}

export interface OrgChartProps<T = unknown> {
  /** Controlled data. */
  value?: OrgNode<T>[];
  /** Initial data when uncontrolled. */
  defaultValue?: OrgNode<T>[];
  /** Called once per move; in controlled mode, apply `nodes` to accept it. */
  onChange?: (nodes: OrgNode<T>[], move: MoveEvent<T>) => void;
  /** Allows moving people by dragging or with the keyboard. Default `false`. */
  editable?: boolean;
  /** Extra rule on top of the built-in one (no cycles). */
  canMove?: (move: MoveEvent<T>) => boolean;
  /** Replaces the content of the standard card. */
  renderNode?: (node: OrgNode<T>, state: NodeState) => ReactNode;
  /** Declared, not measured, so the layout is deterministic. Default 220 x 88. */
  nodeSize?: NodeSize | ((node: OrgNode<T>) => NodeSize);
  /** Side where the root sits. Default `top`. */
  orientation?: Orientation;
  /** Stacks sibling leaves in a column. */
  compact?: boolean;
  /** Line shape. Default `step`. */
  connector?: ConnectorStyle;
  /** Folded nodes, controlled. */
  collapsedIds?: string[];
  defaultCollapsedIds?: string[];
  /**
   * Levels open at the start: 0 shows only the roots, 1 the roots and their direct
   * reports. Ignored when `defaultCollapsedIds` is given.
   */
  defaultExpandedDepth?: number;
  onCollapsedChange?: (ids: string[]) => void;
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  /** A click on a card selects it, a click on the background clears. */
  onSelect?: (node: OrgNode<T> | null) => void;
  /** Language of the interface texts. Default `en`. */
  locale?: Locale;
  /** Search, zoom, fold and export bar. Default `true`. */
  toolbar?: boolean;
  labels?: Partial<Labels>;
  ref?: Ref<OrgChartHandle>;
  /** Called once per distinct set of data problems. */
  onError?: (error: OrgChartError) => void;
  /** Default `auto`, which follows the system. */
  theme?: 'light' | 'dark' | 'auto';
  className?: string;
  style?: CSSProperties;
}
