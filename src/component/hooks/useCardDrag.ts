/**
 * Dragging a card onto a new manager (OC-08). A mouse drags after 5 px; a finger after a
 * long press, so that a swipe over a card still pans and a second finger pinches.
 */
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { edgeVelocity, findNodeAt } from '../../core/drag';
import type { Layout } from '../../core/layout';
import type { Point } from '../../core/types';
import { panBy, type View } from '../../core/view';
import { capturePointer, cardId, isInteractive, toLocal } from '../dom';
import { useDragListeners } from './useDragListeners';
import { useStableCallback } from './useStableCallback';
import { DRAG_THRESHOLD, type useViewGestures } from './useViewGestures';
import type { useViewport } from './useViewport';

const LONG_PRESS = 300;

export interface DragState {
  id: string;
  target: string | null;
  valid: boolean;
}

interface CardDragOptions {
  rootRef: RefObject<HTMLElement | null>;
  editable: boolean;
  layout: Layout;
  latest: ReturnType<typeof useViewport>['latest'];
  actions: ReturnType<typeof useViewport>['actions'];
  control: ReturnType<typeof useViewGestures>['control'];
  canMoveTo: (id: string, to: string) => boolean;
  onDrop: (id: string, to: string) => void;
  onPick: (id: string) => void;
  onCancel: () => void;
}

interface Session {
  id: string;
  pointerId: number;
  touch: boolean;
  start: Point;
  last: Point;
  /** Where the card was grabbed, in world units from its corner. */
  grab: Point;
  timer?: ReturnType<typeof setTimeout>;
  frame?: number;
  state: DragState | null;
}

export function useCardDrag(options: CardDragOptions) {
  const session = useRef<Session | null>(null);
  const ghost = useRef<HTMLElement | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const { rootRef, layout } = options;

  const world = (view: View, point: Point) => ({
    x: (point.x - view.x) / view.scale,
    y: (point.y - view.y) / view.scale,
  });

  const placeGhost = () => {
    const current = session.current;
    const root = rootRef.current;
    if (!current || !root || !ghost.current) return;
    const { view } = options.latest.current;
    const at = toLocal(root, current.last);
    const x = at.x - current.grab.x * view.scale;
    const y = at.y - current.grab.y * view.scale;
    ghost.current.style.transform = `translate(${x}px, ${y}px) scale(${view.scale})`;
  };

  /** Recomputes the drop target under the pointer. */
  const track = useStableCallback(() => {
    const current = session.current;
    const root = rootRef.current;
    if (!current?.state || !root) return;
    const { view } = options.latest.current;
    const hit = findNodeAt(options.layout, world(view, toLocal(root, current.last)));
    const target = hit === current.id ? null : hit;
    if (target !== current.state.target) {
      const valid = target !== null && options.canMoveTo(current.id, target);
      current.state = { id: current.id, target, valid };
      setDrag(current.state);
    }
    placeGhost();
  });

  const finish = useStableCallback((cancelled: boolean) => {
    const current = session.current;
    if (!current) return;
    session.current = null;
    clearTimeout(current.timer);
    if (current.frame !== undefined) cancelAnimationFrame(current.frame);
    delete rootRef.current?.dataset.dragging;
    setDrag(null);
    if (cancelled && current.state) options.onCancel();
  });

  const autoPan = useStableCallback(() => {
    const current = session.current;
    const root = rootRef.current;
    if (!current?.state || !root) return;
    const { size } = options.latest.current;
    const speed = size ? edgeVelocity(toLocal(root, current.last), size) : { x: 0, y: 0 };
    if (speed.x || speed.y) options.actions.update((v) => panBy(v, speed.x, speed.y));
    // Every frame: the view moves under a pointer that may be still.
    track();
  });

  const activate = useStableCallback(() => {
    const current = session.current;
    const root = rootRef.current;
    if (!current || !root) return;
    options.control.release(current.pointerId);
    options.control.setDragged(true);
    capturePointer(root, current.pointerId);
    root.dataset.dragging = 'card';
    current.state = { id: current.id, target: null, valid: false };
    setDrag(current.state);
    options.onPick(current.id);
    const loop = () => {
      autoPan();
      if (session.current === current) current.frame = requestAnimationFrame(loop);
    };
    track();
    current.frame = requestAnimationFrame(loop);
  });

  const move = useStableCallback((event: globalThis.PointerEvent) => {
    const current = session.current;
    if (!current || event.pointerId !== current.pointerId) return;
    if (!current.touch && event.buttons === 0) return finish(true);
    current.last = { x: event.clientX, y: event.clientY };
    if (current.state) return track();
    const far =
      Math.hypot(current.last.x - current.start.x, current.last.y - current.start.y) >=
      DRAG_THRESHOLD;
    if (!far) return;
    // A moving finger is panning, not pressing.
    if (current.touch) finish(false);
    else activate();
  });

  const up = useStableCallback((event: globalThis.PointerEvent) => {
    const current = session.current;
    if (!current || event.pointerId !== current.pointerId) return;
    current.last = { x: event.clientX, y: event.clientY };
    track();
    const state = current.state;
    const valid = state?.valid === true && state.target !== null;
    finish(!valid);
    if (valid) options.onDrop(state.id, state.target!);
  });

  useDragListeners(session, { move, up, finish });

  // The data may remove the dragged person meanwhile.
  useEffect(() => {
    if (session.current && !layout.nodes.has(session.current.id)) finish(true);
  }, [layout, finish]);

  /** Returns true when the pointer belongs to a card and the view must not pan with it. */
  const onPointerDown = useStableCallback((event: PointerEvent<HTMLElement>): boolean => {
    const previous = session.current;
    if (previous) {
      finish(true);
      // A second finger: the first one goes back to the view, to pinch.
      if (!event.isPrimary) options.control.track(previous.pointerId, previous.last);
    }
    const root = event.currentTarget;
    const target = event.target as Element;
    if (!options.editable || !event.isPrimary || event.button !== 0) return false;
    if (!root.contains(target) || isInteractive(target, root)) return false;
    const id = cardId(target);
    const node = id === null ? undefined : options.layout.nodes.get(id);
    if (!node) return false;
    const start = { x: event.clientX, y: event.clientY };
    const at = world(options.latest.current.view, toLocal(root, start));
    const touch = event.pointerType === 'touch';
    session.current = {
      id: node.id,
      pointerId: event.pointerId,
      touch,
      start,
      last: start,
      grab: { x: at.x - node.x, y: at.y - node.y },
      state: null,
    };
    if (touch) session.current.timer = setTimeout(activate, LONG_PRESS);
    else options.control.setDragged(false);
    return !touch;
  });

  const ghostRef = useStableCallback((element: HTMLElement | null) => {
    ghost.current = element;
    // `inert` through the DOM: React 18 does not know the attribute.
    element?.setAttribute('inert', '');
    placeGhost();
  });

  return { drag, onPointerDown, ghostRef };
}
