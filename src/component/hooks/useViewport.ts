/**
 * State of the view (OC-05): fits on the first render with content, follows container
 * resizes, and is never reset by new data.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { Layout } from '../../core/layout';
import type { NodeSize, Point, Rect } from '../../core/types';
import {
  centerView,
  fitView,
  holdPoint,
  IDENTITY_VIEW,
  resizeView,
  revealRect,
  zoomAt,
  type View,
} from '../../core/view';
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect';

export interface ViewportActions {
  /** Applies a change made by the user or the host; from then on resizes keep the centre. */
  update: (change: (view: View) => View) => void;
  fit: () => void;
  zoomTo: (scale: number) => void;
  /** Multiplies the scale around the centre. */
  zoomBy: (factor: number) => void;
  center: (point: Point) => void;
  hold: (before: Point, after: Point) => void;
  /** Pans just enough to show a box. */
  reveal: (box: Rect) => void;
}

interface ViewportState {
  view: View;
  /** `null` until the container can be measured. */
  size: NodeSize | null;
}

export function useViewport(rootRef: RefObject<HTMLElement | null>, content: Layout) {
  const [state, setState] = useState<ViewportState>({ view: IDENTITY_VIEW, size: null });
  const latest = useRef(state);
  const flags = useRef({ fitted: false, moved: false, content });
  useIsomorphicLayoutEffect(() => {
    latest.current = state;
  });

  const measure = useCallback((): NodeSize | null => {
    const root = rootRef.current;
    if (!root || root.clientWidth <= 0 || root.clientHeight <= 0) return null;
    return { width: root.clientWidth, height: root.clientHeight };
  }, [rootRef]);

  const actions = useMemo<ViewportActions>(() => {
    const change = (next: (view: View, size: NodeSize) => View) => {
      const size = measure();
      if (!size) return;
      setState((current) => {
        const view = next(current.view, size);
        if (view === current.view) return current;
        flags.current.moved = true;
        return { view, size };
      });
    };
    const zoom = (scale: (current: number) => number) =>
      change((view, size) =>
        zoomAt(view, { x: size.width / 2, y: size.height / 2 }, scale(view.scale)),
      );
    return {
      update: (next) => change(next),
      fit: () => {
        const size = measure();
        const { content } = flags.current;
        if (!size || content.width <= 0) return;
        Object.assign(flags.current, { fitted: true, moved: false });
        const [main] = content.nodes.values();
        const focus = main && { x: main.x + main.width / 2, y: main.y + main.height / 2 };
        setState({ view: fitView(content, size, focus), size });
      },
      zoomTo: (scale) => zoom(() => scale),
      zoomBy: (factor) => zoom((current) => current * factor),
      center: (point) => change((view, size) => centerView(view, point, size)),
      hold: (before, after) => {
        if (before.x !== after.x || before.y !== after.y) {
          change((view) => holdPoint(view, before, after));
        }
      },
      reveal: (box) => change((view, size) => revealRect(view, box, size)),
    };
  }, [measure]);

  useIsomorphicLayoutEffect(() => {
    flags.current.content = content;
    if (!flags.current.fitted) actions.fit();
  }, [content, actions]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      const size = measure();
      if (!size) return;
      if (!flags.current.fitted || !flags.current.moved) return actions.fit();
      setState(({ view, size: previous }) => ({
        view: previous ? resizeView(view, previous, size) : view,
        size,
      }));
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, [rootRef, measure, actions]);

  return { view: state.view, size: state.size, latest, actions };
}
