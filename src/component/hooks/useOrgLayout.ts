/** Memoised layout of the visible nodes. */
import { useMemo } from 'react';
import { layoutTree } from '../../core/layout';
import type { OrgIndex } from '../../core/model';
import { sizeGetter } from '../../core/size';
import type { Orientation } from '../../core/types';
import type { OrgChartProps } from '../types';

export function useOrgLayout<T>(
  index: OrgIndex<T>,
  nodeSize: OrgChartProps<T>['nodeSize'],
  orientation: Orientation,
  compact: boolean,
  collapsed: ReadonlySet<string>,
) {
  return useMemo(
    () => layoutTree(index, { getSize: sizeGetter(nodeSize), orientation, compact, collapsed }),
    [index, nodeSize, orientation, compact, collapsed],
  );
}
