// @vitest-environment jsdom
import { act, fireEvent, render } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { OrgChart, type OrgChartHandle, type OrgChartProps } from '../src';
import { arrowDirection, stepThrough } from '../src/core/navigate';
import { card, people, status, toggleOf, useMeasurableDom, view } from './dom';
import { node } from './helpers';

useMeasurableDom();

const setup = (props: Partial<OrgChartProps> = {}) => {
  const ref = createRef<OrgChartHandle>();
  const onChange = vi.fn();
  const element = (extra: Partial<OrgChartProps>) => (
    <OrgChart ref={ref} defaultValue={people} editable onChange={onChange} {...props} {...extra} />
  );
  const chart = render(element({}), { wrapper: StrictMode });
  return {
    onChange,
    handle: ref.current!,
    rerender: (extra: Partial<OrgChartProps>) => chart.rerender(element(extra)),
  };
};
const focused = () => document.activeElement?.getAttribute('data-roc-id');
const press = (key: string, init: object = {}) =>
  fireEvent.keyDown(document.activeElement!, { key, ...init });
const start = (id = 'boss') => act(() => card(id)!.focus());

describe('tree semantics', () => {
  it('exposes the tree with one tab stop', () => {
    setup({ locale: 'es' });
    expect(document.querySelector('[role="tree"]')!.getAttribute('aria-label')).toBe('Organigrama');
    const ops = card('ops')!;
    expect(ops.getAttribute('role')).toBe('treeitem');
    expect(
      ['aria-level', 'aria-setsize', 'aria-posinset', 'aria-selected'].map((a) =>
        ops.getAttribute(a),
      ),
    ).toEqual(['2', '2', '2', 'false']);
    expect(ops.hasAttribute('aria-expanded')).toBe(false);
    expect(document.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    expect(toggleOf('boss').tabIndex).toBe(-1);
  });

  it('maps arrows to the orientation', () => {
    expect(arrowDirection('ArrowDown', 'top')).toBe('child');
    expect(arrowDirection('ArrowDown', 'bottom')).toBe('parent');
    expect(arrowDirection('ArrowRight', 'left')).toBe('child');
    expect(arrowDirection('ArrowRight', 'right')).toBe('parent');
    expect(stepThrough(['a', 'b', 'c'], 'a', 1, (id) => id !== 'b')).toBe('c');
    expect(stepThrough(['a'], 'a', 1, () => true)).toBeNull();
  });
});

describe('keyboard', () => {
  it.each([
    ['top', 'ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'],
    ['left', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'],
  ] as const)(
    'walks compact columns as they are drawn (%s)',
    (orientation, on, back, next, prev) => {
      const staff = [
        node('boss'),
        node('a', 'boss'),
        node('b', 'boss'),
        node('a1', 'a'),
        node('a2', 'a'),
        node('a3', 'a'),
        node('b1', 'b'),
      ];
      setup({ defaultValue: staff, compact: true, orientation });
      start('a');
      const walk = [on, on, on, on, back, next, prev, back, back, back].map((key) => {
        press(key);
        return focused();
      });
      expect(walk).toEqual(['a1', 'a2', 'a3', 'a3', 'a2', 'b1', 'a3', 'a2', 'a1', 'a']);
    },
  );

  it('walks the tree, folds and selects', () => {
    setup();
    start();
    press('ArrowDown');
    expect(focused()).toBe('lead');
    press('ArrowRight');
    expect(focused()).toBe('ops');
    press('ArrowUp');
    expect(focused()).toBe('boss');
    press('End');
    expect(focused()).toBe('ops');
    press('Home');
    press('-');
    expect(card('boss')!.getAttribute('aria-expanded')).toBe('false');
    expect(status()).toBe('boss collapsed, 3 hidden');
    press('ArrowDown');
    expect(card('boss')!.getAttribute('aria-expanded')).toBe('true');
    press('ArrowUp');
    expect(card('lead')).toBeNull();
    press('+');
    press(' ');
    expect(card('boss')!.getAttribute('aria-selected')).toBe('true');
    expect(focused()).toBe('boss');
  });

  it('zooms, fits and pans', () => {
    setup();
    start();
    const fitted = view();
    press('i');
    expect(view().scale).toBeCloseTo(fitted.scale * 1.25);
    press('ArrowLeft', { shiftKey: true });
    const panned = view();
    press('o');
    expect(view()).not.toEqual(panned);
    press('0');
    expect(view()).toEqual(fitted);
    press('i', { ctrlKey: true });
    expect(view()).toEqual(fitted);
  });

  it('brings the focused node into view', () => {
    const { handle } = setup();
    act(() => handle.zoomTo(2.5));
    start();
    for (const key of ['End', 'Home']) {
      press(key);
      const { x, scale } = view();
      const element = card(focused()!)!;
      const left = x + parseFloat(element.style.left) * scale;
      expect(left).toBeGreaterThanOrEqual(0);
      expect(left).toBeLessThan(800);
    }
  });

  it('moves a person, skipping invalid managers', () => {
    const { onChange } = setup();
    start('boss');
    press('ArrowDown');
    press('ArrowDown');
    expect(focused()).toBe('dev');
    press('m');
    expect(status()).toContain('José picked up');
    press('ArrowRight');
    expect(status()).toBe('New manager: ops');
    expect(card('ops')!.dataset.drop).toBe('valid');
    press('Enter');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(status()).toBe('José now reports to ops');
    expect(focused()).toBe('dev');
  });

  it('keeps the focus on a person moved under a folded manager', () => {
    setup({ defaultCollapsedIds: ['ops'] });
    start('boss');
    press('ArrowDown');
    press('ArrowDown');
    press('m');
    press('ArrowRight');
    press('Enter');
    expect(card('ops')!.getAttribute('aria-expanded')).toBe('true');
    expect(focused()).toBe('dev');
  });

  it('cancels with Escape and removes the manager with R', () => {
    const { onChange } = setup();
    start('ops');
    press('m');
    press('ArrowRight');
    press('Escape');
    expect(status()).toBe('Move cancelled');
    expect(onChange).not.toHaveBeenCalled();
    press('m');
    press('r');
    press('Enter');
    expect(onChange.mock.calls[0]![1]).toMatchObject({ toParentId: null });
    expect(status()).toBe('ops is now at the top level');
    expect(card('ops')!.getAttribute('aria-level')).toBe('1');
    expect(focused()).toBe('ops');
  });

  it('does not move when read only, and keeps controlled data as it was', () => {
    const readOnly = setup({ editable: false });
    start('ops');
    press('m');
    expect(status()).toBe('');
    readOnly.rerender({ editable: true, value: people });
    press('m');
    press('ArrowRight');
    press('Enter');
    expect(readOnly.onChange).toHaveBeenCalledTimes(1);
    expect(card('ops')!.getAttribute('aria-level')).toBe('2');
  });

  it('leaves the keys of controls inside custom cards alone', () => {
    setup({ renderNode: (n) => <input aria-label={n.id} /> });
    const input = card('boss')!.querySelector('input')!;
    act(() => input.focus());
    expect(fireEvent.keyDown(input, { key: 'ArrowDown' })).toBe(true);
    expect(fireEvent.keyDown(input, { key: 'm' })).toBe(true);
    expect(document.activeElement).toBe(input);
  });

  it('never loses focus', () => {
    const { handle, rerender } = setup({ value: people });
    start('boss');
    press('ArrowDown');
    press('ArrowDown');
    act(() => handle.collapseAll());
    expect(focused()).toBe('boss');
    act(() => handle.expandAll());
    press('ArrowDown');
    press('ArrowDown');
    rerender({ value: people.filter((person) => person.id !== 'dev') });
    expect(focused()).toBe('lead');
    rerender({ value: [people[0]!, people[3]!, people[1]!] });
    expect(focused()).toBe('lead');
  });

  it('announces search results', () => {
    const { handle } = setup({ locale: 'es' });
    act(() => void handle.search('jose'));
    expect(status()).toBe('1 resultado');
    act(() => void handle.search('zzz'));
    expect(status()).toBe('Sin resultados');
  });
});
