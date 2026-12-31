/**
 * Keyboard support following the WAI-ARIA tree pattern (OC-09). Arrows point where the
 * node is drawn; `parent`/`child` are Up/Down for orientation `top`, Down/Up for
 * `bottom`, Left/Right for `left` and Right/Left for `right`; the other pair moves along
 * the level.
 *
 * - child: unfolds a folded node, otherwise goes to the first report; in a compact column,
 *   to the next card.
 * - parent: folds an open node, otherwise goes to the manager; in a compact column, to the
 *   previous card first.
 * - Home / End: first and last visible node. Enter / Space: select.
 * - `+` / `-`: unfold / fold. `i` / `o`: zoom in / out. `0`: fit. `c`: centre.
 * - Shift + arrows: pan.
 * - `m` (editable): pick up; arrows walk the valid managers, `+` unfolds the candidate,
 *   `r` chooses no manager, Enter or Space confirms, Escape cancels.
 */
import { useState, type KeyboardEvent } from 'react';
import type { Layout } from '../../core/layout';
import type { OrgIndex } from '../../core/model';
import { arrowDirection, columnNeighbor, levelNeighbor, stepThrough } from '../../core/navigate';
import type { Orientation } from '../../core/types';
import { panBy } from '../../core/view';
import { cardId } from '../dom';
import { format, type Texts } from '../labels';
import type { ViewportActions } from './useViewport';

const PAN_STEP = 80;
const PAN: Record<string, [number, number]> = {
  ArrowLeft: [PAN_STEP, 0],
  ArrowRight: [-PAN_STEP, 0],
  ArrowUp: [0, PAN_STEP],
  ArrowDown: [0, -PAN_STEP],
};

export interface KeyboardMove {
  id: string;
  /** `undefined` until a destination is chosen; `null` means no manager. */
  target: string | null | undefined;
}

interface KeyboardOptions {
  orientation: Orientation;
  editable: boolean;
  index: OrgIndex;
  layout: Layout;
  collapsed: ReadonlySet<string>;
  labels: Texts;
  actions: ViewportActions;
  moveTo: (id: string) => void;
  select: (id: string) => void;
  toggle: (id: string) => void;
  canMoveTo: (id: string, to: string | null) => boolean;
  commit: (id: string, to: string | null) => void;
  announce: (text: string) => void;
}

export function useTreeKeyboard(options: KeyboardOptions) {
  const { index, layout, labels, announce, actions } = options;
  const [moving, setMoving] = useState<KeyboardMove | null>(null);
  const move = moving && layout.nodes.has(moving.id) ? moving : null;
  const name = (id: string) => index.byId.get(id)!.name;

  const cancel = () => {
    if (!move) return;
    setMoving(null);
    announce(labels.cancelled);
  };

  const fold = (id: string, folded: boolean) => {
    if (index.childrenOf.has(id) && options.collapsed.has(id) !== folded) options.toggle(id);
  };

  const choose = (target: string | null) => {
    setMoving({ id: move!.id, target });
    announce(
      target === null
        ? labels.rootTarget
        : format(labels.target, { name: name(target) }, labels.locale),
    );
    const box = target === null ? undefined : layout.nodes.get(target);
    if (box) actions.reveal(box);
  };

  /** Keys while a person is picked up. */
  const onMoveKey = (key: string): boolean => {
    const { id, target } = move!;
    const direction = arrowDirection(key, options.orientation);
    if (direction || key === 'Home' || key === 'End') {
      const step = direction === 'prev' || direction === 'parent' || key === 'End' ? -1 : 1;
      const from = direction ? (target ?? index.parentOf.get(id) ?? id) : null;
      const next = stepThrough([...layout.nodes.keys()], from, step, (to) =>
        options.canMoveTo(id, to),
      );
      if (next === null) announce(labels.noTarget);
      else choose(next);
    } else if (key === 'r') {
      if (options.canMoveTo(id, null)) choose(null);
      else announce(labels.noTarget);
    } else if (key === '+' || key === '=') {
      if (target) fold(target, false);
    } else if (key === 'Enter' || key === ' ') {
      setMoving(null);
      if (target === undefined) announce(labels.cancelled);
      else options.commit(id, target);
    } else if (key === 'Escape' || key === 'm') cancel();
    else return false;
    return true;
  };

  const onBrowseKey = (key: string, id: string): boolean => {
    const direction = arrowDirection(key, options.orientation);
    const hasReports = index.childrenOf.has(id);
    const open = hasReports && !options.collapsed.has(id);
    const go = (to: string | null | undefined) => {
      if (to != null) options.moveTo(to);
    };
    if (direction === 'child') {
      if (hasReports && !open) options.toggle(id);
      else go(index.childrenOf.get(id)?.[0] ?? columnNeighbor(options, id, 1));
    } else if (direction === 'parent') {
      if (open) options.toggle(id);
      else go(columnNeighbor(options, id, -1) ?? index.parentOf.get(id));
    } else if (direction) go(levelNeighbor(options, id, direction === 'next' ? 1 : -1));
    else if (key === 'Home') go(layout.nodes.keys().next().value);
    else if (key === 'End') go([...layout.nodes.keys()].pop());
    else if (key === 'Enter' || key === ' ') options.select(id);
    else if (key === '+' || key === '=') fold(id, false);
    else if (key === '-') fold(id, true);
    else if (key === 'i') actions.zoomBy(1.25);
    else if (key === 'o') actions.zoomBy(0.8);
    else if (key === '0') actions.fit();
    else if (key === 'c') {
      const box = layout.nodes.get(id)!;
      actions.center({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
    } else if (key === 'm' && options.editable) {
      setMoving({ id, target: undefined });
      announce(format(labels.pickedUp, { name: name(id) }, labels.locale));
    } else return false;
    return true;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Tab') return cancel();
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement;
    const id = cardId(target);
    if (id === null || !layout.nodes.has(id)) return;
    // Controls inside a card keep their keys; the fold button only its activation keys.
    if (!target.hasAttribute('data-roc-id')) {
      if (!target.classList.contains('roc-toggle')) return;
      if (event.key === 'Enter' || event.key === ' ') return;
    }
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const pan = event.shiftKey ? PAN[key] : undefined;
    if (pan) actions.update((v) => panBy(v, ...pan));
    else if (!(move ? onMoveKey(key) : onBrowseKey(key, id))) return;
    event.preventDefault();
    event.stopPropagation();
  };

  return { move, onKeyDown, cancel };
}
