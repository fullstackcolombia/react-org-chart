/** Moves the view once a requested change has reached the layout. */
import { useCallback, useRef, useState } from 'react';
import type { Layout } from '../../core/layout';
import type { OrgIndex } from '../../core/model';
import type { Point } from '../../core/types';
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect';
import type { ViewportActions } from './useViewport';

export interface AnchorContext {
  index: OrgIndex;
  collapsed: ReadonlySet<string>;
}

export function useViewAnchor(
  layout: Layout,
  { index, collapsed }: AnchorContext,
  { hold, center, fit }: ViewportActions,
) {
  const anchor = useRef<{
    id: string;
    before: Point;
    ready: (context: AnchorContext) => boolean;
  } | null>(null);
  const [fitRequest, setFitRequest] = useState<{ expected: ReadonlySet<string> } | null>(null);
  const [centerRequest, setCenterRequest] = useState<{ id: string } | null>(null);
  const done = useRef(new WeakSet<object>());
  const current = useRef(layout);

  // In controlled mode the change may arrive later, or never.
  useIsomorphicLayoutEffect(() => {
    current.current = layout;
    const held = anchor.current;
    if (!held || !held.ready({ index, collapsed })) return;
    const after = layout.nodes.get(held.id);
    if (after) hold(held.before, after);
    anchor.current = null;
  }, [layout, index, collapsed, hold]);

  useIsomorphicLayoutEffect(() => {
    if (!fitRequest || done.current.has(fitRequest)) return;
    const { expected } = fitRequest;
    if (expected.size !== collapsed.size || [...collapsed].some((id) => !expected.has(id))) return;
    done.current.add(fitRequest);
    fit();
  }, [fitRequest, layout, collapsed, fit]);

  useIsomorphicLayoutEffect(() => {
    const node = centerRequest && layout.nodes.get(centerRequest.id);
    if (!node || done.current.has(centerRequest)) return;
    done.current.add(centerRequest);
    center({ x: node.x + node.width / 2, y: node.y + node.height / 2 });
  }, [centerRequest, layout, center]);

  /** Keeps `id` where it is on screen once `ready`. Call before making the change. */
  const keepStill = useCallback((id: string, ready: (context: AnchorContext) => boolean) => {
    const node = current.current.nodes.get(id);
    anchor.current = node ? { id, before: node, ready } : null;
  }, []);
  const centerOnNode = useCallback((id: string) => setCenterRequest({ id }), []);
  /** Fits once exactly `expected` is folded. */
  const fitWhen = useCallback((expected: ReadonlySet<string>) => setFitRequest({ expected }), []);

  return { keepStill, centerOnNode, fitWhen };
}
