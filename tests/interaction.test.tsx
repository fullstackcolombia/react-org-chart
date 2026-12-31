// @vitest-environment jsdom
import { act, fireEvent, render } from '@testing-library/react';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { OrgChart, type OrgChartHandle, type OrgChartProps } from '../src';
import {
  card,
  drag,
  expectAt,
  people,
  resize,
  root,
  screen,
  size,
  toggleOf,
  useMeasurableDom,
  view,
} from './dom';
import { node } from './helpers';

useMeasurableDom();

describe('view', () => {
  it('fits on mount and keeps the view when the data changes', () => {
    const chart = render(<OrgChart value={people} />, { wrapper: StrictMode });
    const fitted = view();
    expect(fitted.scale).toBeLessThanOrEqual(1);
    expect(fitted.x).toBeGreaterThan(0);
    chart.rerender(<OrgChart value={[...people, node('new', 'ops')]} />);
    expect(view()).toEqual(fitted);
  });

  it('waits for data before fitting', () => {
    const chart = render(<OrgChart value={[]} />);
    chart.rerender(<OrgChart value={people} />);
    expect(view().y).toBeGreaterThan(0);
  });

  it('zooms only with ctrl or meta and leaves the plain wheel to the page', () => {
    render(<OrgChart value={people} />);
    const before = view();
    expect(fireEvent.wheel(root(), { deltaY: -100 })).toBe(true);
    expect(view()).toEqual(before);
    const wheel = { deltaY: -100, clientX: 100, clientY: 50 };
    expect(fireEvent.wheel(root(), { ...wheel, ctrlKey: true })).toBe(false);
    const after = view();
    expect(after.scale).toBeGreaterThan(before.scale);
    expect((100 - after.x) / after.scale).toBeCloseTo((100 - before.x) / before.scale, 6);
    expect(fireEvent.wheel(root(), { ...wheel, metaKey: true })).toBe(false);
  });

  it('pans by dragging, without selecting', () => {
    const onSelect = vi.fn();
    render(<OrgChart value={people} onSelect={onSelect} />);
    const before = view();
    drag(card('ops')!, 40);
    expect(view().x).toBe(before.x + 40);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('refits on resize until the user moves, then keeps the centre', () => {
    render(<OrgChart value={people} />);
    const first = view();
    size.width = 1000;
    resize();
    expect(view().x).toBe(first.x + 100);
    drag(root(), 30);
    const moved = view();
    size.width = 600;
    resize();
    expect(view().x).toBe(moved.x - 200);
    expect(view().scale).toBe(moved.scale);
  });

  it('works without ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    expect(() => render(<OrgChart value={people} />)).not.toThrow();
  });
});

describe('collapse', () => {
  function Controlled() {
    const [ids, setIds] = useState<string[]>([]);
    return <OrgChart value={people} collapsedIds={ids} onCollapsedChange={setIds} />;
  }

  it.each([
    ['uncontrolled', <OrgChart key="u" defaultValue={people} />],
    ['controlled', <Controlled key="c" />],
  ])('keeps the pressed card still (%s)', (_, element) => {
    render(element, { wrapper: StrictMode });
    for (const id of ['boss', 'boss', 'lead', 'lead']) {
      const before = screen(id);
      fireEvent.click(toggleOf(id));
      expectAt(screen(id), before);
    }
  });

  it('shows the hidden count, aria-expanded and translated labels', () => {
    const onChange = vi.fn();
    render(<OrgChart value={people} locale="es" onCollapsedChange={onChange} />);
    fireEvent.click(toggleOf('boss'));
    expect(toggleOf('boss').textContent).toBe('3');
    expect(toggleOf('boss').getAttribute('aria-expanded')).toBe('false');
    expect(toggleOf('boss').getAttribute('aria-label')).toBe('Desplegar (3 ocultos): boss');
    expect(card('lead')).toBeNull();
    expect(onChange).toHaveBeenLastCalledWith(['boss']);
  });

  it('keeps a controlled value the host does not change', () => {
    const onChange = vi.fn();
    render(<OrgChart value={people} collapsedIds={[]} onCollapsedChange={onChange} />);
    fireEvent.click(toggleOf('boss'));
    fireEvent.click(toggleOf('boss'));
    expect(onChange.mock.calls).toEqual([[['boss']], [['boss']]]);
    expect(card('lead')).not.toBeNull();
  });

  it('applies defaultExpandedDepth, also to data that loads later', () => {
    const chart = render(<OrgChart value={[]} defaultExpandedDepth={1} />);
    chart.rerender(<OrgChart value={people} defaultExpandedDepth={1} />);
    expect(card('lead')).not.toBeNull();
    expect(card('dev')).toBeNull();
  });
});

describe('selection, search and handle', () => {
  const setup = (props: Partial<OrgChartProps> = {}) => {
    const ref = createRef<OrgChartHandle>();
    render(<OrgChart ref={ref} value={people} {...props} />);
    return ref.current!;
  };

  it('selects with its path and clears on the background', () => {
    const onSelect = vi.fn();
    setup({ onSelect });
    fireEvent.click(card('dev')!);
    expect(onSelect).toHaveBeenLastCalledWith(people[2]);
    expect(document.querySelectorAll('[data-path]')).toHaveLength(3);
    expect(document.querySelectorAll('.roc-line-active')).toHaveLength(2);
    fireEvent.click(root());
    expect(onSelect).toHaveBeenLastCalledWith(null);
    expect(document.querySelectorAll('[data-path]')).toHaveLength(0);
  });

  it('ignores buttons and links inside custom cards', () => {
    const onSelect = vi.fn();
    setup({ onSelect, renderNode: (n) => <a href={`#${n.id}`}>{n.name}</a> });
    const before = view();
    drag(card('ops')!.querySelector('a')!, 40);
    expect(view()).toEqual(before);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('finds an accented name in a folded branch, reveals and centres it', () => {
    const handle = setup({ defaultExpandedDepth: 0 });
    let ids: string[] = [];
    act(() => {
      ids = handle.search('jose');
    });
    expect(ids).toEqual(['dev']);
    expect(card('dev')!.hasAttribute('data-matched')).toBe(true);
    const [x, y] = screen('dev');
    const { scale } = view();
    expectAt([x! + 110 * scale, y! + 44 * scale], [400, 300]);
    act(() => void handle.search(''));
    expect(document.querySelectorAll('[data-matched]')).toHaveLength(0);
  });

  it('folds, unfolds, zooms, centres and fits', () => {
    const handle = setup();
    const fitted = view();
    act(() => handle.collapseAll());
    expect(card('lead')).toBeNull();
    act(() => handle.centerOn('dev'));
    expect(card('dev')).not.toBeNull();
    act(() => handle.zoomTo(2));
    expect(view().scale).toBe(2);
    act(() => handle.expandAll());
    act(() => handle.fit());
    expect(view()).toEqual(fitted);
  });
});
