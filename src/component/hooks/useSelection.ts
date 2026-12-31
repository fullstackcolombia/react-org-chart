/** Controlled or uncontrolled selection (OC-07). */
import { useCallback, useState } from 'react';
import type { OrgIndex } from '../../core/model';
import type { OrgNode } from '../../core/types';

export function useSelection<T>(
  index: OrgIndex<T>,
  selectedId: string | null | undefined,
  defaultSelectedId: string | null | undefined,
  onSelect: ((node: OrgNode<T> | null) => void) | undefined,
) {
  const [own, setOwn] = useState(defaultSelectedId ?? null);
  const selected = selectedId !== undefined ? selectedId : own;

  const select = useCallback(
    (id: string | null) => {
      if (id === selected) return;
      setOwn(id);
      onSelect?.(id === null ? null : (index.byId.get(id) ?? null));
    },
    [index, selected, onSelect],
  );

  return { selected, select };
}
