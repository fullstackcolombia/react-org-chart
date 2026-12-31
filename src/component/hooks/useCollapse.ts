/** Controlled or uncontrolled set of folded nodes (OC-06). */
import { useCallback, useMemo, useReducer, useRef, useState } from 'react';
import { idsBeyondDepth } from '../../core/collapse';
import type { OrgIndex } from '../../core/model';
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect';

const EMPTY: string[] = [];

interface CollapseOptions {
  collapsedIds?: string[];
  defaultCollapsedIds?: string[];
  defaultExpandedDepth?: number;
  onCollapsedChange?: (ids: string[]) => void;
}

export function useCollapse(index: OrgIndex, options: CollapseOptions) {
  const { collapsedIds, defaultCollapsedIds, defaultExpandedDepth, onCollapsedChange } = options;
  const [own, setOwn] = useState<string[] | null>(defaultCollapsedIds ?? null);
  // The initial depth is applied once, when the data first arrives (it may load later).
  if (own === null && index.byId.size > 0) {
    setOwn(
      defaultExpandedDepth === undefined ? EMPTY : idsBeyondDepth(index, defaultExpandedDepth),
    );
  }
  const ids = collapsedIds ?? own ?? EMPTY;
  const collapsed = useMemo<ReadonlySet<string>>(() => new Set(ids), [ids]);

  const latest = useRef({ collapsed, onCollapsedChange });
  // Re-renders after a change, so a controlled value the host rejected is read back.
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  useIsomorphicLayoutEffect(() => {
    latest.current = { collapsed, onCollapsedChange };
  });

  /** Applies `mutate` to a copy of the set; reports only real changes. */
  const change = useCallback((mutate: (draft: Set<string>) => void) => {
    const current = latest.current.collapsed;
    const next = new Set(current);
    mutate(next);
    if (next.size === current.size && [...next].every((id) => current.has(id))) return;
    // Updated at once so that consecutive handle calls build on each other.
    latest.current.collapsed = next;
    const list = [...next];
    setOwn(list);
    latest.current.onCollapsedChange?.(list);
    rerender();
  }, []);

  return { collapsed, change };
}
