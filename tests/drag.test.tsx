// @vitest-environment jsdom
import { act, fireEvent, render } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { OrgChart, type OrgChartHandle, type OrgChartProps } from '../src';
import { canDrop, edgeVelocity } from '../src/core/drag';
import { buildIndex } from '../src/core/model';
import {
  card,
  center,
  expectAt,
  mouse,
  people,
  root,
  screen,
  status,
  toggleOf,
  touch,
  useMeasurableDom,
  view,
} from './dom';

useMeasurableDom();

const setup = (props: Partial<OrgChartProps> = {}) => {
  const onChange = vi.fn();
  const onSelect = vi.fn();
  const ref = createRef<OrgChartHandle>();
  render(
    <OrgChart
      ref={ref}
      defaultValue={people}
      editable
      onChange={onChange}
      onSelect={onSelect}
      {...props}
    />,
    { wrapper: StrictMode },
  );
  return { onChange, onSelect, handle: ref.current! };
};

/** Starts a mouse drag of `id` and leaves the pointer over `over`. */
function hold(id: string, over: string | { clientX: number; clientY: number }) {
  const to = typeof over === 'string' ? center(over) : over;
  fireEvent.pointerDown(card(id)!, { ...mouse, ...center(id) });
  fireEvent.pointerMove(window, { ...mouse, ...to });
  return to;
}
function dropOn(id: string, over: string) {
  const to = hold(id, over);
  fireEvent.pointerUp(window, { ...mouse, ...to });
  fireEvent.click(card(id) ?? root());
}
const level = (id: string) => card(id)!.getAttribute('aria-level');
const ghost = () => document.querySelector('.roc-ghost');

describe('drag to reorganize', () => {
  it('moves once, without selecting', () => {
    const { onChange, onSelect } = setup();
    const before = view();
    hold('dev', 'ops');
    expect(card('ops')!.dataset.drop).toBe('valid');
    expect(card('dev')!.dataset.source).toBe('true');
    expect(ghost()?.hasAttribute('inert')).toBe(true);
    fireEvent.pointerUp(window, { ...mouse, ...center('ops') });
    fireEvent.click(root());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]![1]).toMatchObject({ fromParentId: 'lead', toParentId: 'ops' });
    expect(onSelect).not.toHaveBeenCalled();
    expect(card('lead')!.hasAttribute('aria-expanded')).toBe(false);
    expect(card('ops')!.getAttribute('aria-expanded')).toBe('true');
    expect(status()).toBe('José now reports to ops');
    expect(view().scale).toBe(before.scale);
    expect(ghost()).toBeNull();
  });

  it.each([
    ['its current manager', 'dev', 'lead'],
    ['a descendant', 'lead', 'dev'],
  ])('refuses %s', (_, id, over) => {
    const { onChange } = setup();
    hold(id, over);
    expect(card(over)!.dataset.drop).toBe('invalid');
    fireEvent.pointerUp(window, { ...mouse, ...center(over) });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('refuses itself, the background and what canMove rejects', () => {
    const { onChange } = setup({ canMove: ({ toParentId }) => toParentId !== 'ops' });
    dropOn('dev', 'dev');
    hold('dev', 'ops');
    expect(card('ops')!.dataset.drop).toBe('invalid');
    fireEvent.pointerUp(window, { ...mouse, ...center('ops') });
    const away = hold('dev', { clientX: 5, clientY: 300 });
    fireEvent.pointerUp(window, { ...mouse, ...away });
    expect(onChange).not.toHaveBeenCalled();
    expect(canDrop(buildIndex(people), 'dev', 'dev', undefined)).toBe(false);
  });

  it('stays as it was when a controlled host ignores the change', () => {
    const { onChange } = setup({ value: people, defaultCollapsedIds: ['ops'] });
    const before = screen('dev');
    dropOn('dev', 'ops');
    expect(onChange).toHaveBeenCalledTimes(1);
    expectAt(screen('dev'), before);
    expect(level('dev')).toBe('3');
  });

  it('unfolds a collapsed manager and keeps it still', () => {
    setup({ defaultCollapsedIds: ['lead'] });
    const before = screen('lead');
    dropOn('ops', 'lead');
    expect(card('lead')!.getAttribute('aria-expanded')).toBe('true');
    expect(level('ops')).toBe('3');
    expectAt(screen('lead'), before);
    expect(toggleOf('lead')).toBeTruthy();
  });

  it.each([
    ['Escape', () => fireEvent.keyDown(window, { key: 'Escape' })],
    ['pointercancel', () => fireEvent.pointerCancel(window, mouse)],
    ['window blur', () => fireEvent.blur(window)],
  ])('is cancelled by %s', (_, cancel) => {
    const { onChange } = setup();
    hold('dev', 'ops');
    cancel();
    expect(ghost()).toBeNull();
    fireEvent.pointerUp(window, { ...mouse, ...center('ops') });
    expect(onChange).not.toHaveBeenCalled();
    expect(status()).toBe('Move cancelled');
  });

  it('pans instead when not editable', () => {
    const { onChange } = setup({ editable: false });
    const before = view();
    hold('dev', 'ops');
    expect(ghost()).toBeNull();
    expect(view()).not.toEqual(before);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('pans with a swipe and drags after a long press', () => {
    vi.useFakeTimers();
    const { onChange } = setup();
    const before = view();
    const from = center('dev');
    fireEvent.pointerDown(card('dev')!, { ...touch, ...from });
    fireEvent.pointerMove(window, { ...touch, ...from, clientX: from.clientX + 40 });
    act(() => void vi.advanceTimersByTime(400));
    expect(ghost()).toBeNull();
    expect(view().x).toBe(before.x + 40);
    fireEvent.pointerUp(window, touch);

    fireEvent.pointerDown(card('dev')!, { ...touch, ...center('dev') });
    act(() => void vi.advanceTimersByTime(300));
    expect(ghost()).not.toBeNull();
    fireEvent.pointerMove(window, { ...touch, ...center('ops') });
    fireEvent.pointerUp(window, { ...touch, ...center('ops') });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('turns into a pinch with a second finger', () => {
    vi.useFakeTimers();
    const { onChange } = setup();
    const from = center('dev');
    fireEvent.pointerDown(card('dev')!, { ...touch, ...from });
    act(() => void vi.advanceTimersByTime(300));
    const second = { ...touch, pointerId: 2, isPrimary: false };
    const at = { clientX: from.clientX + 100, clientY: from.clientY };
    const before = view();
    fireEvent.pointerDown(root(), { ...second, ...at });
    expect(ghost()).toBeNull();
    fireEvent.pointerMove(window, { ...second, ...at, clientX: at.clientX + 100 });
    expect(view().scale).toBeCloseTo(before.scale * 2);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('scrolls by itself near an edge', () => {
    vi.useFakeTimers();
    setup();
    hold('dev', { clientX: 795, clientY: 300 });
    const before = view().x;
    act(() => void vi.advanceTimersByTime(100));
    expect(view().x).toBeLessThan(before);
    expect(edgeVelocity({ x: 400, y: 300 }, { width: 800, height: 600 })).toEqual({ x: 0, y: 0 });
  });
});

describe('expandAll and collapseAll', () => {
  it.each([false, true])('fit the new layout (controlled %s)', (controlled) => {
    let apply = () => {};
    const ref = createRef<OrgChartHandle>();
    const element = (ids?: string[]) => (
      <OrgChart
        ref={ref}
        value={people}
        collapsedIds={ids}
        onCollapsedChange={(next) => {
          apply = () => chart.rerender(element(next));
        }}
      />
    );
    const chart = render(element(controlled ? [] : undefined));
    const fitted = view();
    const flush = () => controlled && act(() => apply());
    act(() => ref.current!.collapseAll());
    flush();
    const folded = view();
    expect(card('lead')).toBeNull();
    expect(folded).not.toEqual(fitted);
    act(() => ref.current!.expandAll());
    flush();
    expect(view()).toEqual(fitted);
  });
});
