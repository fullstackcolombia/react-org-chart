/** Small DOM helpers shared by the gestures, the selection and the keyboard. */
import type { Point } from '../core/types';

// `data-roc-nodrag` lets custom cards opt an element out of the gestures.
const INTERACTIVE =
  'button, a[href], input, select, textarea, label, summary, [contenteditable], [role="button"], [data-roc-nodrag]';

/** Whether the event started on a control inside the chart. */
export function isInteractive(target: Element, root: Element): boolean {
  const control = target.closest(INTERACTIVE);
  return control !== null && control !== root && root.contains(control);
}

/** Id of the card containing `target`, if any. */
export const cardId = (target: Element): string | null =>
  target.closest('[data-roc-id]')?.getAttribute('data-roc-id') ?? null;

/** The mounted card of a node. Compared by value, so ids need no escaping. */
export const findCard = (root: Element, id: string): HTMLElement | undefined =>
  Array.from(root.querySelectorAll<HTMLElement>('[data-roc-id]')).find(
    (element) => element.getAttribute('data-roc-id') === id,
  );

/** Client coordinates to container coordinates. */
export function toLocal(root: Element, { x, y }: Point): Point {
  const box = root.getBoundingClientRect();
  return { x: x - box.left, y: y - box.top };
}

/** Keeps receiving a pointer outside the chart. Optional: window listeners back it up. */
export function capturePointer(root: Element, pointerId: number): void {
  try {
    root.setPointerCapture?.(pointerId);
  } catch {
    // The pointer is already gone.
  }
}
