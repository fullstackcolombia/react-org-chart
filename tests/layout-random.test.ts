// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { NodeSize, Orientation, OrgNode } from '../src';
import { layoutTree, type Layout, type PlacedNode } from '../src/core/layout';
import { buildIndex } from '../src/core/model';
import type { Point } from '../src/core/types';
import { node } from './helpers';

const ORIENTATIONS: Orientation[] = ['top', 'bottom', 'left', 'right'];

/** Mulberry32: small seeded generator, so failures can be reproduced. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomTree(seed: number) {
  const next = random(seed);
  const count = 2 + Math.floor(next() * 80);
  const nodes: OrgNode[] = [];
  const sizes = new Map<string, NodeSize>();
  for (let i = 0; i < count; i++) {
    const parent = i === 0 || next() < 0.05 ? null : String(Math.floor(next() ** 2 * i));
    nodes.push(node(String(i), parent));
    sizes.set(String(i), { width: 40 + next() * 260, height: 30 + next() * 200 });
  }
  return { index: buildIndex(nodes), getSize: (n: OrgNode) => sizes.get(n.id)! };
}

const overlaps = (a: PlacedNode, b: PlacedNode) =>
  a.x < b.x + b.width - 1e-6 &&
  b.x < a.x + a.width - 1e-6 &&
  a.y < b.y + b.height - 1e-6 &&
  b.y < a.y + a.height - 1e-6;

/** Sweep along x: only boxes that share a horizontal stretch are compared. */
function overlappingPairs({ nodes }: Layout) {
  const sorted = [...nodes.values()].sort((a, b) => a.x - b.x);
  const found: [string, string][] = [];
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i]!;
    for (let j = i + 1; j < sorted.length && sorted[j]!.x < a.x + a.width - 1e-6; j++) {
      if (overlaps(a, sorted[j]!)) found.push([a.id, sorted[j]!.id]);
    }
  }
  return found;
}

/** The point lies on the outline of the box. */
function onBorder({ x, y }: Point, box: PlacedNode) {
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
  const inX = x >= box.x - 1e-6 && x <= box.x + box.width + 1e-6;
  const inY = y >= box.y - 1e-6 && y <= box.y + box.height + 1e-6;
  return (
    (inX && (near(y, box.y) || near(y, box.y + box.height))) ||
    (inY && (near(x, box.x) || near(x, box.x + box.width)))
  );
}

// Failures are gathered with their seed and asserted once: an `expect` per box is slow.
describe.each(ORIENTATIONS)('layout towards %s', (orientation) => {
  it.each([false, true])('never overlaps and lines touch the cards (compact %s)', (compact) => {
    const failures: string[] = [];
    for (let seed = 1; seed <= 150; seed++) {
      const { index, getSize } = randomTree(seed);
      const layout = layoutTree(index, { getSize, orientation, compact });
      const fail = (problem: string) => failures.push(`seed ${seed}: ${problem}`);
      for (const [a, b] of overlappingPairs(layout)) fail(`${a} overlaps ${b}`);
      if (layout.nodes.size !== index.byId.size) fail('nodes are missing');
      if (layout.edges.length !== index.byId.size - index.roots.length) fail('wrong edge count');
      for (const box of layout.nodes.values()) {
        const inside =
          box.x >= -1e-6 &&
          box.y >= -1e-6 &&
          box.x + box.width <= layout.width + 1e-6 &&
          box.y + box.height <= layout.height + 1e-6;
        if (!inside) fail(`${box.id} is outside the chart`);
      }
      for (const edge of layout.edges) {
        const start = edge.points[0]!;
        const end = edge.points[edge.points.length - 1]!;
        if (!onBorder(start, layout.nodes.get(edge.parentId)!)) fail(`start of ${edge.childId}`);
        if (!onBorder(end, layout.nodes.get(edge.childId)!)) fail(`end of ${edge.childId}`);
      }
    }
    expect(failures).toEqual([]);
  });

  it('centres a parent over its children', () => {
    const vertical = orientation === 'top' || orientation === 'bottom';
    const failures: string[] = [];
    for (let seed = 1; seed <= 50; seed++) {
      const { index, getSize } = randomTree(seed);
      const { nodes } = layoutTree(index, { getSize, orientation });
      const center = (id: string) => {
        const box = nodes.get(id)!;
        return vertical ? box.x + box.width / 2 : box.y + box.height / 2;
      };
      for (const [parent, children] of index.childrenOf) {
        const middle = (center(children[0]!) + center(children[children.length - 1]!)) / 2;
        if (Math.abs(center(parent) - middle) > 1e-6) failures.push(`seed ${seed}: ${parent}`);
      }
    }
    expect(failures).toEqual([]);
  });
});
