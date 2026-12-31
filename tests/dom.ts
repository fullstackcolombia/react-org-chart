/** Shared DOM setup: a measurable container and helpers to read the chart. */
import { act, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, expect, vi } from 'vitest';
import { node } from './helpers';

export const size = { width: 800, height: 600 };
export let resize = () => {};

/** jsdom does not lay out: the container takes `size`. */
export function mockLayout() {
  Object.assign(size, { width: 800, height: 600 });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => size.width);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => size.height);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = () => act(callback);
      }
      observe() {}
      disconnect() {}
    },
  );
}

export function unmockLayout() {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
}

/** Call once per test file. */
export function useMeasurableDom() {
  beforeEach(mockLayout);
  afterEach(() => {
    cleanup();
    unmockLayout();
  });
}

export const people = [
  node('boss'),
  node('lead', 'boss'),
  { ...node('dev', 'lead'), name: 'José' },
  node('ops', 'boss'),
];

export const root = () => document.querySelector<HTMLElement>('.roc-viewport')!;
export const card = (id: string) => document.querySelector<HTMLElement>(`[data-roc-id="${id}"]`);
export const toggleOf = (id: string) => card(id)!.querySelector('button')!;
export const cards = () => document.querySelectorAll('.roc-canvas .roc-node');
export const status = () => document.querySelector('[role="status"]')!.textContent;

export function view() {
  const canvas = document.querySelector<HTMLElement>('.roc-canvas')!;
  const [x, y, scale] = canvas.style.transform.match(/-?[\d.]+(e-?\d+)?/g)!.map(Number);
  return { x: x!, y: y!, scale: scale! };
}
/** Screen position of a card's corner. */
export function screen(id: string) {
  const { x, y, scale } = view();
  const style = card(id)!.style;
  return [x + parseFloat(style.left) * scale, y + parseFloat(style.top) * scale];
}
export function center(id: string) {
  const [x, y] = screen(id);
  const { scale } = view();
  const style = card(id)!.style;
  return {
    clientX: x! + (parseFloat(style.width) * scale) / 2,
    clientY: y! + (parseFloat(style.height) * scale) / 2,
  };
}
export function expectAt(actual: number[], expected: number[]) {
  actual.forEach((value, i) => expect(value).toBeCloseTo(expected[i]!, 6));
}
export const mouse = { pointerId: 1, button: 0, buttons: 1, isPrimary: true, pointerType: 'mouse' };
export const touch = { ...mouse, pointerType: 'touch' };

/** Presses, moves and releases, then clicks like a browser would. */
export function drag(element: Element, dx: number) {
  fireEvent.pointerDown(element, { ...mouse, clientX: 10, clientY: 10 });
  fireEvent.pointerMove(window, { ...mouse, clientX: 10 + dx, clientY: 10 });
  fireEvent.pointerUp(window, { ...mouse, clientX: 10 + dx, clientY: 10 });
  fireEvent.click(element);
}
