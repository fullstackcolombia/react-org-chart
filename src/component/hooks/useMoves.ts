/**
 * Commits a re-parenting from the pointer or the keyboard (OC-08). The chart only reacts
 * (unfold the new manager, announce) once the data really changed, so a controlled host
 * that rejects the move leaves everything as it was.
 */
import { useRef } from 'react';
import { canDrop, type CanMove } from '../../core/drag';
import type { OrgIndex } from '../../core/model';
import { moveNode } from '../../core/move';
import type { MoveEvent, OrgNode } from '../../core/types';
import { format, type Texts } from '../labels';
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect';
import { useStableCallback } from './useStableCallback';
import type { AnchorContext } from './useViewAnchor';

interface MovesOptions<T> {
  nodes: OrgNode<T>[];
  index: OrgIndex<T>;
  apply: (nodes: OrgNode<T>[]) => void;
  canMove: CanMove<T>;
  onChange: ((nodes: OrgNode<T>[], move: MoveEvent<T>) => void) | undefined;
  change: (mutate: (draft: Set<string>) => void) => void;
  keepStill: (id: string, ready: (context: AnchorContext) => boolean) => void;
  announce: (text: string) => void;
  labels: Texts;
  onMoved: (id: string) => void;
}

export function useMoves<T>(options: MovesOptions<T>) {
  const { index, change, announce, labels, onMoved } = options;
  const pending = useRef<{ id: string; to: string | null } | null>(null);

  useIsomorphicLayoutEffect(() => {
    const move = pending.current;
    if (!move || index.parentOf.get(move.id) !== move.to) return;
    pending.current = null;
    onMoved(move.id);
    const name = index.byId.get(move.id)!.name;
    if (move.to === null) return announce(format(labels.movedToRoot, { name }, labels.locale));
    const to = move.to;
    change((draft) => draft.delete(to));
    const target = index.byId.get(to)!.name;
    announce(format(labels.moved, { name, target }, labels.locale));
  }, [index, change, announce, labels, onMoved]);

  const canMoveTo = useStableCallback((id: string, to: string | null) =>
    canDrop(options.index, id, to, options.canMove),
  );

  const commit = useStableCallback((id: string, to: string | null) => {
    if (!canMoveTo(id, to)) return;
    const result = moveNode(options.nodes, id, to, options.index)!;
    pending.current = { id, to };
    if (to !== null) {
      options.keepStill(
        to,
        ({ index, collapsed }) => index.parentOf.get(id) === to && !collapsed.has(to),
      );
    }
    options.apply(result.nodes);
    options.onChange?.(result.nodes, result.move);
  });

  return { canMoveTo, commit };
}
