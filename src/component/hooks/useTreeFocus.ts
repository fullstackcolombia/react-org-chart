/**
 * Roving tabindex of the tree (OC-09). Focus never gets lost: when its node is folded,
 * deleted or re-ordered it moves to the node itself or its nearest visible manager.
 */
import { useCallback, useEffect, useRef, useState, type FocusEvent, type RefObject } from 'react';
import type { Layout } from '../../core/layout';
import type { OrgIndex } from '../../core/model';
import { getPathToRoot } from '../../core/tree';
import type { Rect } from '../../core/types';
import { cardId, findCard } from '../dom';
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect';
import { useStableCallback } from './useStableCallback';

interface Focused {
  id: string;
  /** Chain of command when last seen, to find a survivor. */
  path: string[];
  index: OrgIndex;
}

export function useTreeFocus(
  rootRef: RefObject<HTMLElement | null>,
  index: OrgIndex,
  layout: Layout,
  selected: string | null,
  reveal: (box: Rect) => void,
) {
  const [focused, setFocused] = useState<Focused | null>(null);
  const visible = (id: string | null | undefined) => id != null && layout.nodes.has(id);
  const current: string | null = focused
    ? (focused.path.find(visible) ?? layout.nodes.keys().next().value ?? null)
    : visible(selected)
      ? selected
      : (layout.nodes.keys().next().value ?? null);
  if (focused && current !== null && (current !== focused.id || focused.index !== index)) {
    setFocused({ id: current, path: getPathToRoot(index, current), index });
  }

  const inside = useRef(false);
  const requested = useRef(false);
  const pointer = useRef(false);

  const set = useCallback(
    (id: string) => setFocused({ id, path: getPathToRoot(index, id), index }),
    [index],
  );
  /** Focuses a node, mounting it and bringing it into view. */
  const moveTo = useCallback(
    (id: string) => {
      requested.current = true;
      set(id);
    },
    [set],
  );

  /** Makes a moved node the current one; it takes the focus only if the tree has it. */
  const follow = useStableCallback((id: string) => {
    requested.current = inside.current;
    set(id);
  });

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || current === null) return;
    const lost = inside.current && !root.contains(document.activeElement);
    if (!requested.current && !lost) return;
    findCard(root, current)?.focus({ preventScroll: true });
    const box = layout.nodes.get(current);
    if (requested.current && box) reveal(box);
    requested.current = false;
  });

  useEffect(() => {
    const release = () => {
      pointer.current = false;
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    return () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    };
  }, []);

  const onFocus = (event: FocusEvent<HTMLElement>) => {
    inside.current = true;
    const id = cardId(event.target);
    if (id === null || !layout.nodes.has(id)) return;
    if (id !== current || !focused) set(id);
    // A pressed card stays put; keyboard focus brings it on screen.
    if (!pointer.current) reveal(layout.nodes.get(id)!);
  };

  const onBlur = (event: FocusEvent<HTMLElement>) => {
    const root = event.currentTarget;
    const { target, relatedTarget } = event;
    if (relatedTarget) {
      inside.current = root.contains(relatedTarget);
      return;
    }
    // A removed card also blurs; only a real departure counts.
    queueMicrotask(() => {
      if (target.isConnected && !root.contains(document.activeElement)) inside.current = false;
    });
  };

  const notePointer = useCallback(() => {
    pointer.current = true;
  }, []);

  return { current, moveTo, follow, onFocus, onBlur, notePointer };
}
