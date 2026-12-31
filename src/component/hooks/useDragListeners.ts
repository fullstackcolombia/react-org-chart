/** Window events that follow or cancel a card drag. All handlers must be stable. */
import { useEffect, type RefObject } from 'react';

interface DragListeners {
  move: (event: PointerEvent) => void;
  up: (event: PointerEvent) => void;
  finish: (cancelled: boolean) => void;
}

export function useDragListeners(
  session: RefObject<{ touch: boolean; state: object | null } | null>,
  { move, up, finish }: DragListeners,
): void {
  useEffect(() => {
    const cancel = () => finish(true);
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !session.current?.state) return;
      event.preventDefault();
      event.stopPropagation();
      finish(true);
    };
    // A long press must not open the context menu.
    const menu = (event: Event) => {
      if (session.current?.touch) event.preventDefault();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('blur', cancel);
    window.addEventListener('keydown', escape, true);
    window.addEventListener('contextmenu', menu, true);
    return () => {
      finish(false);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('blur', cancel);
      window.removeEventListener('keydown', escape, true);
      window.removeEventListener('contextmenu', menu, true);
    };
  }, [session, move, up, finish]);
}
