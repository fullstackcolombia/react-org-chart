// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { OrgChart, type OrgChartHandle, type OrgNode } from '../src';
import { buildIndex } from '../src/core/model';
import { preorderIds } from '../src/core/tree';
import { cull, renderWindow } from '../src/core/visible';
import { card, cards, drag, mockLayout, root, size, unmockLayout, view } from './dom';
import { node } from './helpers';

const staff = Array.from({ length: 2000 }, (_, i) =>
  node(`${i}`, i ? `${Math.floor((i - 1) / 5)}` : null),
);

// Mounting 2,000 people takes seconds in jsdom: once for all the cases.
describe('virtualization', () => {
  const renderNode = vi.fn((n: OrgNode) => n.name);
  const ref = createRef<OrgChartHandle>();
  let mountedAtFit = 0;
  let fitted = { scale: 0 };

  beforeAll(() => {
    mockLayout();
    Object.assign(size, { width: 1000, height: 600 });
    render(<OrgChart ref={ref} value={staff} renderNode={renderNode} />, { wrapper: StrictMode });
    mountedAtFit = cards().length;
    fitted = view();
    // jsdom needs seconds for 2,000 cards, more than the default on a busy machine.
  }, 30_000);
  afterAll(() => {
    cleanup();
    unmockLayout();
  });
  beforeEach(() => {
    act(() => {
      ref.current!.zoomTo(1);
      ref.current!.centerOn('0');
    });
  });

  it('mounts fewer than 200 of 2,000 cards at scale 1', () => {
    expect(view().scale).toBe(1);
    expect(cards().length).toBeGreaterThan(0);
    expect(cards().length).toBeLessThan(200);
  });

  it('opens a huge chart at a usable scale, without mounting everybody', () => {
    // Fitting 390,000 px left cards half a pixel wide and froze Chrome.
    expect(fitted.scale).toBe(0.1);
    expect(mountedAtFit).toBeGreaterThan(0);
    expect(mountedAtFit).toBeLessThan(500);
  });

  it('does not render cards again on a small pan', () => {
    renderNode.mockClear();
    const before = view();
    drag(root(), 30);
    expect(view().x).toBe(before.x + 30);
    expect(renderNode).not.toHaveBeenCalled();
    // Crossing the threshold renders only the newcomers.
    const mounted = new Set([...cards()].map((c) => c.getAttribute('data-roc-id')));
    drag(root(), 900);
    expect(renderNode).toHaveBeenCalled();
    expect(renderNode.mock.calls.filter(([n]) => mounted.has(n.id))).toEqual([]);
  });

  it('keeps the focused node mounted off screen', () => {
    const first = cards()[0] as HTMLElement;
    const id = first.dataset.rocId!;
    act(() => first.focus());
    drag(root(), 100_000);
    expect(card(id)).not.toBeNull();
    fireEvent.keyDown(card(id)!, { key: 'End' });
    expect(document.activeElement?.getAttribute('data-roc-id')).toBe(
      preorderIds(buildIndex(staff)).pop(),
    );
  });
});

describe('visible area', () => {
  it('keeps lines that cross the screen with both ends outside', () => {
    const edge = {
      parentId: 'a',
      childId: 'b',
      kind: 'tree' as const,
      points: [
        { x: -500, y: 50 },
        { x: 900, y: 50 },
      ],
    };
    const layout = { nodes: new Map(), edges: [edge], width: 0, height: 0 };
    expect(cull(layout, { x: 0, y: 0, width: 100, height: 100 }).edges).toEqual([edge]);
  });

  it('keeps its window until the screen leaves it', () => {
    const viewport = { width: 100, height: 100 };
    const first = renderWindow(null, { x: 0, y: 0, scale: 1 }, viewport);
    expect(renderWindow(first, { x: -40, y: 0, scale: 1 }, viewport)).toBe(first);
    expect(renderWindow(first, { x: -60, y: 0, scale: 1 }, viewport)).not.toBe(first);
    expect(renderWindow(first, { x: 0, y: 0, scale: 4 }, viewport)).not.toBe(first);
  });
});
