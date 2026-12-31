/**
 * Pointer and wheel gestures that move the view (OC-05). `control` lets card dragging take
 * a pointer away and hand it back. A plain wheel is left to the page.
 */
import { useCallback, useEffect, useMemo, useRef, type PointerEvent, type RefObject } from 'react';
import type { Point } from '../../core/types';
import { panBy, pinchView, wheelFactor, zoomAt, type View } from '../../core/view';
import { capturePointer, isInteractive, toLocal } from '../dom';

/** Movement below this is a click, not a drag. */
export const DRAG_THRESHOLD = 5;

export function useViewGestures(
  rootRef: RefObject<HTMLElement | null>,
  update: (change: (view: View) => View) => void,
) {
  const pointers = useRef(new Map<number, Point>());
  const dragged = useRef(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const active = pointers.current;
    const end = (event: globalThis.PointerEvent) => {
      active.delete(event.pointerId);
      if (active.size === 0) delete root.dataset.dragging;
    };
    const move = (event: globalThis.PointerEvent) => {
      const previous = active.get(event.pointerId);
      if (!previous) return;
      // The button was released where no `pointerup` reached us.
      if (event.pointerType === 'mouse' && event.buttons === 0) return end(event);
      const next = { x: event.clientX, y: event.clientY };
      const [dx, dy] = [next.x - previous.x, next.y - previous.y];
      if (active.size === 1) {
        // The stored point stays at the origin until the threshold is crossed.
        if (!dragged.current && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
        active.set(event.pointerId, next);
        update((v) => panBy(v, dx, dy));
      } else {
        const other = [...active].find(([id]) => id !== event.pointerId)![1];
        active.set(event.pointerId, next);
        const fixed = toLocal(root, other);
        const [from, to] = [toLocal(root, previous), toLocal(root, next)];
        update((v) => pinchView(v, [from, fixed], [to, fixed]));
      }
      // A card under the finger may be unmounted; the root must keep receiving events.
      if (!root.dataset.dragging) capturePointer(root, event.pointerId);
      dragged.current = true;
      root.dataset.dragging = 'true';
    };
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const anchor = toLocal(root, { x: event.clientX, y: event.clientY });
      const factor = wheelFactor(event.deltaY, event.deltaMode);
      update((v) => zoomAt(v, anchor, v.scale * factor));
    };

    // Not passive: the browser must not zoom the page on top of the chart.
    root.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    return () => {
      root.removeEventListener('wheel', wheel);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      active.clear();
    };
  }, [rootRef, update]);

  const onPointerDown = useCallback((event: PointerEvent<HTMLElement>) => {
    const root = event.currentTarget;
    const target = event.target as Element;
    if (event.button !== 0 || !root.contains(target) || isInteractive(target, root)) return;
    // A new primary pointer means any leftover entry is stale.
    if (event.isPrimary) pointers.current.clear();
    if (pointers.current.size === 0) dragged.current = false;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }, []);

  const control = useMemo(
    () => ({
      track: (id: number, point: Point) => void pointers.current.set(id, point),
      release: (id: number) => void pointers.current.delete(id),
      setDragged: (value: boolean) => {
        dragged.current = value;
      },
    }),
    [],
  );

  /** Whether the click that follows ends a drag and must be ignored. */
  const wasDragged = useCallback(() => dragged.current, []);

  return { onPointerDown, wasDragged, control };
}
