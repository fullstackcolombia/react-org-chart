/**
 * Ordered tree layout with variable node sizes, four orientations and compact leaf
 * columns (OC-03). Pure and iterative; linear apart from the levels a column spans.
 *
 * It works on two abstract axes (`cross` separates siblings, `main` grows from the root)
 * and only maps them to x/y at the end.
 */
import { addParent, appendContour, boxContour, type Contour } from './contour';
import type { OrgIndex } from './model';
import { preorderIds } from './tree';
import type { NodeSize, Orientation, OrgNode, Point, Rect } from './types';
import { buildUnits, type Unit } from './units';

const LAYOUT_GAPS = { sibling: 24, level: 48, stack: 12, indent: 24 } as const;

export interface LayoutOptions {
  getSize: (node: OrgNode) => NodeSize;
  orientation?: Orientation;
  compact?: boolean;
  /** Folded nodes: their descendants are left out. */
  collapsed?: ReadonlySet<string>;
}

export interface PlacedNode extends Rect {
  id: string;
  depth: number;
}

export interface Edge {
  parentId: string;
  childId: string;
  /** `tree` links a level to the next; `stack` reaches into a leaf column. */
  kind: 'tree' | 'stack';
  /** Elbow route from the parent's border to the child's border. */
  points: Point[];
}

export interface Layout {
  /** Visible nodes, in preorder. */
  nodes: Map<string, PlacedNode>;
  edges: Edge[];
  width: number;
  height: number;
}

/** Start of every level: each one is as deep as its tallest non-stacked node. */
function levelStarts(units: Unit[]): number[] {
  const sizes: number[] = [];
  for (const unit of units) {
    if (unit.depth >= 0 && !unit.stacked) {
      sizes[unit.depth] = Math.max(sizes[unit.depth] ?? 0, unit.main);
    }
  }
  const starts = [0];
  for (const size of sizes) starts.push(starts[starts.length - 1]! + size + LAYOUT_GAPS.level);
  return starts;
}

/** How many levels a unit reaches into; only stacked columns exceed one. */
function levelSpan(unit: Unit, starts: number[]): number {
  if (!unit.stacked) return 1;
  const end = starts[unit.depth]! + unit.main;
  let span = 1;
  while (unit.depth + span < starts.length && starts[unit.depth + span]! < end) span++;
  return span;
}

/** Cross-axis centre of every unit, computed bottom-up and then accumulated top-down. */
function placeCenters(units: Unit[], starts: number[]): Map<Unit, number> {
  const contours = new Map<Unit, Contour>();
  const offsets = new Map<Unit, number>();
  for (let u = units.length - 1; u >= 0; u--) {
    const unit = units[u]!;
    const [first, ...rest] = unit.children;
    if (!first) {
      contours.set(unit, boxContour(unit.cross, u === 0 ? 1 : levelSpan(unit, starts)));
      continue;
    }
    const forest = contours.get(first)!;
    const shifts = [0];
    for (const child of rest) {
      shifts.push(appendContour(forest, contours.get(child)!, LAYOUT_GAPS.sibling));
    }
    const center = u === 0 ? 0 : shifts[shifts.length - 1]! / 2;
    unit.children.forEach((child, i) => offsets.set(child, shifts[i]! - center));
    if (u > 0) addParent(forest, center, unit.cross);
    contours.set(unit, forest);
  }

  const centers = new Map<Unit, number>([[units[0]!, 0]]);
  for (const unit of units) {
    for (const child of unit.children) {
      centers.set(child, centers.get(unit)! + offsets.get(child)!);
    }
  }
  return centers;
}

/** Positions every node and routes every line. */
export function layoutTree(index: OrgIndex, options: LayoutOptions): Layout {
  const { orientation = 'top', compact = false, collapsed, getSize } = options;
  const vertical = orientation === 'top' || orientation === 'bottom';
  const reversed = orientation === 'bottom' || orientation === 'right';
  const { level, stack, indent } = LAYOUT_GAPS;

  const units = buildUnits(index, {
    getSize,
    vertical,
    compact,
    collapsed,
    stackGap: stack,
    indent,
  });
  const starts = levelStarts(units);
  const centers = placeCenters(units, starts);

  let min = Infinity;
  let max = -Infinity;
  let depthEnd = 0;
  for (const unit of units.slice(1)) {
    const center = centers.get(unit)!;
    min = Math.min(min, center - unit.cross / 2);
    max = Math.max(max, center + unit.cross / 2);
    depthEnd = Math.max(depthEnd, starts[unit.depth]! + unit.main);
  }
  if (units.length === 1) min = max = 0;

  const toPoint = (cross: number, main: number): Point => {
    const along = reversed ? depthEnd - main : main;
    return vertical ? { x: cross - min, y: along } : { x: along, y: cross - min };
  };

  const placed = new Map<string, PlacedNode>();
  const edges: Edge[] = [];
  for (const unit of units.slice(1)) {
    const left = centers.get(unit)! - unit.cross / 2;
    let main = starts[unit.depth]!;
    for (const card of unit.cards) {
      const cross = unit.stacked ? left + indent : left;
      const a = toPoint(cross, main);
      const b = toPoint(cross + card.cross, main + card.main);
      placed.set(card.id, {
        id: card.id,
        depth: unit.depth,
        x: Math.min(a.x, b.x),
        y: Math.min(a.y, b.y),
        width: Math.abs(b.x - a.x),
        height: Math.abs(b.y - a.y),
      });
      main += card.main + stack;
    }
  }

  for (const parent of units.slice(1)) {
    const from = parent.cards[0]!;
    const center = centers.get(parent)!;
    for (const unit of parent.children) {
      const start = starts[unit.depth]!;
      const bus = start - level / 2;
      const head = [toPoint(center, starts[parent.depth]! + from.main), toPoint(center, bus)];
      const left = centers.get(unit)! - unit.cross / 2;
      let main = start;
      for (const card of unit.cards) {
        const tail = unit.stacked
          ? [
              toPoint(left + indent / 2, bus),
              toPoint(left + indent / 2, main + card.main / 2),
              toPoint(left + indent, main + card.main / 2),
            ]
          : [toPoint(centers.get(unit)!, bus), toPoint(centers.get(unit)!, start)];
        edges.push({
          parentId: from.id,
          childId: card.id,
          kind: unit.stacked ? 'stack' : 'tree',
          points: [...head, ...tail],
        });
        main += card.main + stack;
      }
    }
  }

  const nodes = new Map<string, PlacedNode>();
  for (const id of preorderIds(index)) {
    const node = placed.get(id);
    if (node) nodes.set(id, node);
  }
  const cross = max - min;
  return {
    nodes,
    edges,
    width: vertical ? cross : depthEnd,
    height: vertical ? depthEnd : cross,
  };
}
