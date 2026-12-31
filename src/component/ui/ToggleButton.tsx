/** Folds or unfolds the reports of a node; shows how many are hidden. */
import { format, formatNumber, type Texts } from '../labels';

interface ToggleButtonProps {
  id: string;
  name: string;
  collapsed: boolean;
  hidden: number;
  labels: Texts;
  onToggle: (id: string) => void;
}

export function ToggleButton({ id, name, collapsed, hidden, labels, onToggle }: ToggleButtonProps) {
  const text = collapsed
    ? format(labels.expand, { count: hidden }, labels.locale)
    : labels.collapse;
  return (
    <button
      type="button"
      // The tree has a single tab stop; keys fold and `aria-expanded` is on the treeitem.
      tabIndex={-1}
      className="roc-toggle"
      aria-expanded={!collapsed}
      aria-label={`${text}: ${name}`}
      onClick={() => onToggle(id)}
    >
      {collapsed ? formatNumber(hidden, labels.locale) : '\u2212'}
    </button>
  );
}
