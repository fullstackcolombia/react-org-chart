/** What is highlighted: the selection with its chain of command, and the search matches. */
import { useMemo, useState } from 'react';
import { pathSet } from '../../core/collapse';
import type { OrgIndex } from '../../core/model';
import { searchNodes } from '../../core/search';
import type { OrgChartProps } from '../types';
import { useSelection } from './useSelection';

export function useHighlights<T>(index: OrgIndex<T>, props: Omit<OrgChartProps<T>, 'ref'>) {
  const { selected, select } = useSelection(
    index,
    props.selectedId,
    props.defaultSelectedId,
    props.onSelect,
  );
  const path = useMemo(() => pathSet(index, selected), [index, selected]);
  const [query, setQuery] = useState('');
  /** Position of the match shown by the toolbar. */
  const [at, setAt] = useState(0);
  const matches = useMemo(() => searchNodes(index, query), [index, query]);
  const matched = useMemo(() => new Set(matches), [matches]);
  const search = { query, matches, at: Math.min(at, Math.max(0, matches.length - 1)), setAt };
  return { selected, select, path, matched, setQuery, search };
}
