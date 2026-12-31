/** Everything derived from the data: index, folded nodes and layout. */
import { useMemo } from 'react';
import { buildIndex } from '../../core/model';
import { countDescendants } from '../../core/tree';
import type { OrgChartProps } from '../types';
import { useCollapse } from './useCollapse';
import { useErrorReporter } from './useErrorReporter';
import { useOrgData } from './useOrgData';
import { useOrgLayout } from './useOrgLayout';

export function useOrgModel<T>(props: Omit<OrgChartProps<T>, 'ref'>) {
  const { nodes, apply } = useOrgData(props.value, props.defaultValue);
  const index = useMemo(() => buildIndex(nodes), [nodes]);
  const descendants = useMemo(() => countDescendants(index), [index]);
  /** 1-based position and size of each sibling group, for screen readers. */
  const positions = useMemo(() => {
    const result = new Map<string, { position: number; size: number }>();
    for (const group of [index.roots, ...index.childrenOf.values()]) {
      group.forEach((id, i) => result.set(id, { position: i + 1, size: group.length }));
    }
    return result;
  }, [index]);
  useErrorReporter(index.errors, props.onError);
  const { collapsed, change } = useCollapse(index, props);
  const layout = useOrgLayout(
    index,
    props.nodeSize,
    props.orientation ?? 'top',
    props.compact ?? false,
    collapsed,
  );
  return { nodes, apply, index, descendants, positions, collapsed, change, layout };
}
