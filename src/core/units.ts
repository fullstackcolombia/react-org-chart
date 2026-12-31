/**
 * The boxes the layout places: one per node, or one per column of sibling leaves in
 * compact mode. Listed breadth first, so parents always come before their children.
 */
import type { OrgIndex } from './model';
import type { NodeSize, OrgNode } from './types';

/** A node size expressed along the layout axes. */
export interface Card {
  id: string;
  /** Extent across siblings. */
  cross: number;
  /** Extent from the root outwards. */
  main: number;
}

export interface Unit {
  /** Several cards only when `stacked`; none for the virtual root. */
  cards: Card[];
  stacked: boolean;
  depth: number;
  cross: number;
  main: number;
  children: Unit[];
}

export interface UnitOptions {
  getSize: (node: OrgNode) => NodeSize;
  vertical: boolean;
  compact: boolean;
  /** Nodes whose reports are not placed. */
  collapsed?: ReadonlySet<string>;
  stackGap: number;
  indent: number;
}

function createUnit(cards: Card[], depth: number, stacked: boolean, o: UnitOptions): Unit {
  const widest = cards.reduce((max, card) => Math.max(max, card.cross), 0);
  const total = cards.reduce((sum, card) => sum + card.main, 0);
  return {
    cards,
    stacked,
    depth,
    cross: stacked ? widest + o.indent : widest,
    main: total + o.stackGap * Math.max(0, cards.length - 1),
    children: [],
  };
}

/** Builds the units; `units[0]` is a virtual parent of all roots. */
export function buildUnits(index: OrgIndex, options: UnitOptions): Unit[] {
  const toCard = (id: string): Card => {
    const { width, height } = options.getSize(index.byId.get(id)!);
    return options.vertical
      ? { id, cross: width, main: height }
      : { id, cross: height, main: width };
  };
  const isLeaf = (id: string) => !index.childrenOf.has(id);
  const units = [createUnit([], -1, false, options)];

  // The list grows while it is walked: this is the breadth-first queue.
  for (let u = 0; u < units.length; u++) {
    const parent = units[u]!;
    if (parent.stacked || (u > 0 && options.collapsed?.has(parent.cards[0]!.id))) continue;
    const isRoot = u === 0;
    const ids = isRoot ? index.roots : (index.childrenOf.get(parent.cards[0]!.id) ?? []);
    for (let i = 0; i < ids.length;) {
      let end = i + 1;
      if (options.compact && !isRoot && isLeaf(ids[i]!)) {
        while (end < ids.length && isLeaf(ids[end]!)) end++;
      }
      const cards = ids.slice(i, end).map(toCard);
      const unit = createUnit(cards, parent.depth + 1, cards.length > 1, options);
      parent.children.push(unit);
      units.push(unit);
      i = end;
    }
  }
  return units;
}
