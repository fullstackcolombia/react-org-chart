// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { Orientation } from '../src';
import { connectorPath } from '../src/core/connectors';
import { layoutTree } from '../src/core/layout';
import { buildIndex } from '../src/core/model';
import { node } from './helpers';

describe('layout limits and shapes', () => {
  const getSize = () => ({ width: 100, height: 50 });

  it('handles an empty chart and places the root on the requested side', () => {
    expect(layoutTree(buildIndex([]), { getSize })).toMatchObject({ width: 0, height: 0 });
    const index = buildIndex([node('a'), node('b', 'a')]);
    const at = (orientation: Orientation) => {
      const { nodes } = layoutTree(index, { getSize, orientation });
      return { a: nodes.get('a')!, b: nodes.get('b')! };
    };
    expect(at('top').a.y).toBeLessThan(at('top').b.y);
    expect(at('bottom').a.y).toBeGreaterThan(at('bottom').b.y);
    expect(at('left').a.x).toBeLessThan(at('left').b.x);
    expect(at('right').a.x).toBeGreaterThan(at('right').b.x);
  });

  it('stacks sibling leaves in compact mode', () => {
    const index = buildIndex([node('a'), node('b', 'a'), node('c', 'a'), node('d', 'a')]);
    const { nodes, width } = layoutTree(index, { getSize, compact: true });
    expect(new Set(['b', 'c', 'd'].map((id) => nodes.get(id)!.x)).size).toBe(1);
    expect(width).toBeLessThan(150);
  });

  it('draws the three line styles', () => {
    const index = buildIndex([node('a'), node('b', 'a'), node('c', 'a')]);
    const [edge] = layoutTree(index, { getSize }).edges;
    expect(connectorPath(edge!, 'step').match(/L/g)).toHaveLength(3);
    expect(connectorPath(edge!, 'straight').match(/L/g)).toHaveLength(1);
    expect(connectorPath(edge!, 'curve')).toContain(' C ');
  });

  it('survives a chain of 5,000 levels', () => {
    const chain = Array.from({ length: 5000 }, (_, i) => node(`${i}`, i ? `${i - 1}` : null));
    for (const compact of [false, true]) {
      expect(layoutTree(buildIndex(chain), { getSize, compact }).nodes.size).toBe(5000);
    }
  });

  it('lays out 5,000 nodes quickly', () => {
    const wide = Array.from({ length: 5000 }, (_, i) =>
      node(`${i}`, i ? `${Math.floor((i - 1) / 50)}` : null),
    );
    // Two full runs, best of three so a loaded machine does not fail the test.
    const times = [1, 2, 3].map(() => {
      const start = performance.now();
      layoutTree(buildIndex(wide), { getSize });
      layoutTree(buildIndex(wide), { getSize, compact: true });
      return performance.now() - start;
    });
    expect(Math.min(...times)).toBeLessThan(400);
  });
});

describe('layout limits and shapes', () => {
  const getSize = () => ({ width: 100, height: 50 });

  it('handles an empty chart and places the root on the requested side', () => {
    expect(layoutTree(buildIndex([]), { getSize })).toMatchObject({ width: 0, height: 0 });
    const index = buildIndex([node('a'), node('b', 'a')]);
    const at = (orientation: Orientation) => {
      const { nodes } = layoutTree(index, { getSize, orientation });
      return { a: nodes.get('a')!, b: nodes.get('b')! };
    };
    expect(at('top').a.y).toBeLessThan(at('top').b.y);
    expect(at('bottom').a.y).toBeGreaterThan(at('bottom').b.y);
    expect(at('left').a.x).toBeLessThan(at('left').b.x);
    expect(at('right').a.x).toBeGreaterThan(at('right').b.x);
  });

  it('stacks sibling leaves in compact mode', () => {
    const index = buildIndex([node('a'), node('b', 'a'), node('c', 'a'), node('d', 'a')]);
    const { nodes, width } = layoutTree(index, { getSize, compact: true });
    expect(new Set(['b', 'c', 'd'].map((id) => nodes.get(id)!.x)).size).toBe(1);
    expect(width).toBeLessThan(150);
  });

  it('draws the three line styles', () => {
    const index = buildIndex([node('a'), node('b', 'a'), node('c', 'a')]);
    const [edge] = layoutTree(index, { getSize }).edges;
    expect(connectorPath(edge!, 'step').match(/L/g)).toHaveLength(3);
    expect(connectorPath(edge!, 'straight').match(/L/g)).toHaveLength(1);
    expect(connectorPath(edge!, 'curve')).toContain(' C ');
  });

  it('survives a chain of 5,000 levels', () => {
    const chain = Array.from({ length: 5000 }, (_, i) => node(`${i}`, i ? `${i - 1}` : null));
    for (const compact of [false, true]) {
      expect(layoutTree(buildIndex(chain), { getSize, compact }).nodes.size).toBe(5000);
    }
  });

  it('lays out 5,000 nodes quickly', () => {
    const wide = Array.from({ length: 5000 }, (_, i) =>
      node(`${i}`, i ? `${Math.floor((i - 1) / 50)}` : null),
    );
    const start = performance.now();
    layoutTree(buildIndex(wide), { getSize });
    layoutTree(buildIndex(wide), { getSize, compact: true });
    // Two full runs; the margin absorbs a loaded CI machine.
    expect(performance.now() - start).toBeLessThan(400);
  });
});
