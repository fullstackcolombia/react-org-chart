/** Folds or unfolds a node, holding its card still and announcing it (OC-06). */
import { format, type Texts } from '../labels';
import { useStableCallback } from './useStableCallback';
import type { useOrgModel } from './useOrgModel';
import type { useViewAnchor } from './useViewAnchor';

export function useToggle<T>(
  { index, collapsed, change, descendants }: ReturnType<typeof useOrgModel<T>>,
  keepStill: ReturnType<typeof useViewAnchor>['keepStill'],
  announce: (text: string) => void,
  labels: Texts,
) {
  return useStableCallback((id: string) => {
    const folded = collapsed.has(id);
    keepStill(id, (context) => context.collapsed.has(id) !== folded);
    change((draft) => {
      if (!draft.delete(id)) draft.add(id);
    });
    const text = folded ? labels.expanded : labels.collapsed;
    const values = { name: index.byId.get(id)!.name, count: descendants.get(id)! };
    announce(format(text, values, labels.locale));
  });
}
