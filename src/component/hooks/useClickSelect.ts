/** A click on a card selects it and one on the background clears (OC-07). */
import type { MouseEvent } from 'react';
import { cardId, isInteractive } from '../dom';

export function useClickSelect(wasDragged: () => boolean, select: (id: string | null) => void) {
  return (event: MouseEvent<HTMLElement>) => {
    const root = event.currentTarget;
    const element = event.target as Element;
    // `contains` leaves out portals opened by custom cards.
    if (wasDragged() || !root.contains(element) || isInteractive(element, root)) return;
    select(cardId(element));
  };
}
