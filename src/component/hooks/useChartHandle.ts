/** The methods of `ref`, shared with the toolbar. */
import { useImperativeHandle, useMemo, type Ref } from 'react';
import { ancestorIds } from '../../core/collapse';
import type { OrgIndex } from '../../core/model';
import { searchNodes } from '../../core/search';
import { format, type Texts } from '../labels';
import type { OrgChartHandle } from '../types';
import type { ViewportActions } from './useViewport';

interface HandleDeps {
  index: OrgIndex;
  change: (mutate: (draft: Set<string>) => void) => void;
  actions: ViewportActions;
  centerOnNode: (id: string) => void;
  fitWhen: (collapsed: ReadonlySet<string>) => void;
  setQuery: (text: string) => void;
  setAt: (position: number) => void;
  toBlob: OrgChartHandle['toBlob'];
  announce: (text: string) => void;
  labels: Texts;
}

export function useChartHandle(ref: Ref<OrgChartHandle>, deps: HandleDeps): OrgChartHandle {
  const { index, change, actions, centerOnNode, fitWhen } = deps;
  const { setQuery, setAt, toBlob, announce, labels } = deps;
  const handle = useMemo<OrgChartHandle>(() => {
    const reveal = (ids: string[]) =>
      change((draft) => ancestorIds(index, ids).forEach((id) => draft.delete(id)));
    const centerOn = (id: string) => {
      if (!index.byId.has(id)) return;
      reveal([id]);
      centerOnNode(id);
    };
    /** Folds exactly `ids` and fits once the layout shows it. */
    const foldOnly = (ids: ReadonlySet<string>, message: string) => {
      change((draft) => {
        draft.clear();
        ids.forEach((id) => draft.add(id));
      });
      fitWhen(ids);
      announce(message);
    };
    const announceResults = (count: number) => {
      if (count === 0) return announce(labels.noResults);
      const text = count === 1 ? labels.oneResult : labels.results;
      announce(format(text, { count }, labels.locale));
    };
    return {
      fit: actions.fit,
      zoomTo: actions.zoomTo,
      centerOn,
      expandAll: () => foldOnly(new Set(), labels.allExpanded),
      collapseAll: () => foldOnly(new Set(index.childrenOf.keys()), labels.allCollapsed),
      search: (text) => {
        setQuery(text);
        setAt(0);
        const ids = searchNodes(index, text);
        reveal(ids);
        if (ids[0] !== undefined) centerOnNode(ids[0]);
        if (text.trim()) announceResults(ids.length);
        return ids;
      },
      toBlob,
    };
  }, [index, change, actions, centerOnNode, fitWhen, setQuery, setAt, toBlob, announce, labels]);
  useImperativeHandle(ref, () => handle, [handle]);
  return handle;
}
