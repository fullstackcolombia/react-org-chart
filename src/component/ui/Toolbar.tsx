/**
 * Search, zoom, fold and export controls (OC-12). Outside the tree and the gesture area.
 * A `group`, not a `toolbar`: arrows belong to the search field, so every control is a tab stop.
 */
import { useState } from 'react';
import type { OrgChartError } from '../../core/errors';
import { download } from '../export/download';
import { formatNumber, type Texts } from '../labels';
import type { OrgChartHandle } from '../types';
import { SearchBox, type SearchState } from './SearchBox';
import { ToolButton } from './ToolButton';

interface ToolbarProps {
  labels: Texts;
  handle: OrgChartHandle;
  search: SearchState;
  scale: number;
  zoomBy: (factor: number) => void;
  onError: ((error: OrgChartError) => void) | undefined;
  announce: (text: string) => void;
}

const FILES = [
  { type: 'image/png', name: 'org-chart.png', text: 'PNG', label: 'exportPng' },
  { type: 'image/svg+xml', name: 'org-chart.svg', text: 'SVG', label: 'exportSvg' },
] as const;

export function Toolbar(props: ToolbarProps) {
  const { labels, handle, scale, zoomBy } = props;
  const [busy, setBusy] = useState(false);

  const save = async ({ type, name }: (typeof FILES)[number]) => {
    setBusy(true);
    try {
      download(await handle.toBlob({ type }), name);
    } catch (error) {
      // `toBlob` only rejects with `OrgChartError`.
      props.onError?.(error as OrgChartError);
      props.announce(labels.exportFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="roc-toolbar" role="group" aria-label={labels.toolbar}>
      <SearchBox search={props.search} handle={handle} labels={labels} />
      <div className="roc-group">
        <ToolButton icon="zoomOut" label={labels.zoomOut} onClick={() => zoomBy(0.8)} />
        <span className="roc-zoom" title={labels.zoomLevel}>
          {formatNumber(scale, labels.locale, 'percent')}
        </span>
        <ToolButton icon="zoomIn" label={labels.zoomIn} onClick={() => zoomBy(1.25)} />
        <ToolButton icon="fit" label={labels.fit} onClick={handle.fit} />
      </div>
      <div className="roc-group">
        <ToolButton icon="expandAll" label={labels.expandAll} onClick={handle.expandAll} />
        <ToolButton icon="collapseAll" label={labels.collapseAll} onClick={handle.collapseAll} />
      </div>
      <div className="roc-group">
        {FILES.map((file) => (
          <ToolButton
            key={file.type}
            icon="download"
            label={labels[file.label]}
            text={file.text}
            disabled={busy}
            onClick={() => void save(file)}
          />
        ))}
      </div>
    </div>
  );
}
