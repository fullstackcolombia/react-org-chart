/** Search field with match counter: Enter goes to the next one, Shift+Enter back. */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useStableCallback } from '../hooks/useStableCallback';
import { format, type Texts } from '../labels';
import type { OrgChartHandle } from '../types';
import { ToolButton } from './ToolButton';

export interface SearchState {
  query: string;
  matches: string[];
  at: number;
  setAt: (position: number) => void;
}

/** Wait after the last key, so partial words do not unfold half the chart. */
const DELAY = 300;

export function SearchBox(props: { search: SearchState; handle: OrgChartHandle; labels: Texts }) {
  const { search, handle, labels } = props;
  const { query, matches, at } = search;
  const [draft, setDraft] = useState(query);
  // Follows searches started through `ref`.
  const [seen, setSeen] = useState(query);
  if (seen !== query) {
    setSeen(query);
    setDraft(query);
  }
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const run = useStableCallback((text: string) => void handle.search(text));

  const type = (text: string) => {
    setDraft(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => run(text), DELAY);
  };
  const step = (by: 1 | -1) => {
    if (matches.length === 0) return;
    const next = (at + by + matches.length) % matches.length;
    search.setAt(next);
    handle.centerOn(matches[next]!);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      clearTimeout(timer.current);
      if (draft !== query) run(draft);
      else step(event.shiftKey ? -1 : 1);
    } else if (event.key === 'Escape' && draft) {
      event.stopPropagation();
      clearTimeout(timer.current);
      setDraft('');
      run('');
    }
  };

  const position = { current: matches.length ? at + 1 : 0, count: matches.length };
  return (
    <div className="roc-search">
      <input
        type="search"
        value={draft}
        aria-label={labels.search}
        placeholder={labels.search}
        onChange={(event) => type(event.target.value)}
        onKeyDown={onKeyDown}
      />
      {query.trim() !== '' && (
        <span className="roc-count">{format(labels.matchPosition, position, labels.locale)}</span>
      )}
      <ToolButton
        icon="previous"
        label={labels.previousMatch}
        disabled={matches.length === 0}
        onClick={() => step(-1)}
      />
      <ToolButton
        icon="next"
        label={labels.nextMatch}
        disabled={matches.length === 0}
        onClick={() => step(1)}
      />
    </div>
  );
}
