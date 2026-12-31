/** Toolbar icons: decorative, drawn with the current colour. */
const PATHS = {
  previous: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  zoomIn: 'M12 5v14M5 12h14',
  zoomOut: 'M5 12h14',
  fit: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  expandAll: 'M7 5l5 5 5-5M7 14l5 5 5-5',
  collapseAll: 'M7 10l5-5 5 5M7 19l5-5 5 5',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
};

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="roc-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
