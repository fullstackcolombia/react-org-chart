/** `toBlob`: lays the chart out again, folded or whole, and exports it. */
import type { RefObject } from 'react';
import { layoutTree } from '../../core/layout';
import { sizeGetter } from '../../core/size';
import { exportChart } from '../export/exportChart';
import type { ExportOptions, OrgChartProps } from '../types';
import type { useOrgModel } from './useOrgModel';
import { useStableCallback } from './useStableCallback';

export function useExport<T>(
  hostRef: RefObject<HTMLElement | null>,
  { index, collapsed }: ReturnType<typeof useOrgModel<T>>,
  props: Omit<OrgChartProps<T>, 'ref'>,
) {
  return useStableCallback((options: ExportOptions = {}) => {
    const layout = layoutTree(index, {
      getSize: sizeGetter(props.nodeSize),
      orientation: props.orientation,
      compact: props.compact,
      collapsed: options.includeCollapsed ? undefined : collapsed,
    });
    const connector = props.connector ?? 'step';
    return exportChart({ host: hostRef.current!, index, layout, connector }, options);
  });
}
