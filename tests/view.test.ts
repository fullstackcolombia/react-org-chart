// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { fromTree } from '../src/data';
import { ancestorIds, idsBeyondDepth } from '../src/core/collapse';
import { layoutTree } from '../src/core/layout';
import { buildIndex } from '../src/core/model';
import { searchNodes } from '../src/core/search';
import { fitView, holdPoint, pinchView, resizeView, wheelFactor, zoomAt } from '../src/core/view';
import { node } from './helpers';

const data = [node('a'), node('b', 'a'), node('c', 'b'), node('d', 'a')];

describe('view math', () => {
  const view = { x: 30, y: -10, scale: 0.5 };
  const world = (v: typeof view, x: number, y: number) => [
    (x - v.x) / v.scale,
    (y - v.y) / v.scale,
  ];

  it('keeps the point under the cursor while zooming', () => {
    const next = zoomAt(view, { x: 200, y: 120 }, 1.7);
    expect(next.scale).toBe(1.7);
    expect(world(next, 200, 120)).toEqual(world(view, 200, 120));
    expect(zoomAt(view, { x: 0, y: 0 }, 99).scale).toBe(2.5);
    expect(wheelFactor(-500)).toBeCloseTo(wheelFactor(-25));
  });

  it('pinches around the midpoint', () => {
    const next = pinchView(
      view,
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
      ],
      [
        { x: 0, y: 40 },
        { x: 200, y: 40 },
      ],
    );
    expect(next.scale).toBe(1);
    expect(world(next, 100, 40)).toEqual(world(view, 50, 0));
  });

  it('fits without magnifying', () => {
    const viewport = { width: 500, height: 500 };
    expect(fitView({ width: 100, height: 100 }, viewport)).toEqual({ x: 200, y: 200, scale: 1 });
    expect(fitView({ width: 904, height: 100 }, viewport).scale).toBe(0.5);
  });

  it('never fits below the minimum scale and shows the root instead', () => {
    const viewport = { width: 500, height: 500 };
    const huge = { width: 100_000, height: 800 };
    const fitted = fitView(huge, viewport, { x: 40_000, y: 44 });
    expect(fitted).toEqual({ x: 250 - 4000, y: 210, scale: 0.1 });
    // Near an edge the chart keeps its padding instead of leaving an empty band.
    expect(fitView(huge, viewport, { x: 100, y: 44 }).x).toBe(24);
    expect(fitView(huge, viewport, { x: 99_900, y: 44 }).x).toBe(500 - 10_000 - 24);
    expect(zoomAt(fitted, { x: 0, y: 0 }, 0.01).scale).toBe(0.1);
  });

  it('keeps the centre and holds a point', () => {
    const viewport = { width: 500, height: 500 };
    expect(resizeView(view, viewport, { width: 700, height: 400 })).toMatchObject({
      x: 130,
      y: -60,
    });
    expect(holdPoint(view, { x: 10, y: 10 }, { x: 30, y: 0 })).toMatchObject({ x: 20, y: -5 });
  });
});

describe('collapse', () => {
  const index = buildIndex(data);

  it('opens the requested number of levels', () => {
    expect(idsBeyondDepth(index, 0)).toEqual(['a', 'b']);
    expect(idsBeyondDepth(index, 1)).toEqual(['b']);
    expect([...ancestorIds(index, ['c', 'd'])].sort()).toEqual(['a', 'b']);
  });

  it('leaves folded descendants out of the layout', () => {
    const getSize = () => ({ width: 10, height: 10 });
    for (const compact of [false, true]) {
      const layout = layoutTree(index, { getSize, compact, collapsed: new Set(['b']) });
      expect([...layout.nodes.keys()]).toEqual(['a', 'b', 'd']);
      expect(layout.edges).toHaveLength(2);
    }
  });
});

describe('search', () => {
  const index = buildIndex([
    { ...node('1'), name: 'José Niño', title: 'Gerente', tag: 'Bogotá' },
    { ...node('2'), name: 'Ana', title: 'Gerente', tag: 'Cali' },
  ]);

  it('ignores accents and case and needs every word', () => {
    expect(searchNodes(index, 'jose')).toEqual(['1']);
    expect(searchNodes(index, 'GERENTE bogota')).toEqual(['1']);
    expect(searchNodes(index, 'gerente')).toEqual(['1', '2']);
    expect(searchNodes(index, 'jose cali')).toEqual([]);
    expect(searchNodes(index, '  ')).toEqual([]);
  });
});

it('exposes fromTree on the server entry', () => {
  const map = { node: (s: string) => ({ id: s, name: s }), children: () => undefined };
  expect(fromTree(['a'], map)).toEqual([node('a')]);
});
