/** Toolbar button: icon plus an accessible name, optionally with visible text. */
import { Icon, type IconName } from './icons';

interface ToolButtonProps {
  icon: IconName;
  label: string;
  text?: string;
  disabled?: boolean;
  onClick: () => void;
}

export function ToolButton({ icon, label, text, disabled, onClick }: ToolButtonProps) {
  return (
    <button
      type="button"
      className="roc-tool"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name={icon} />
      {text}
    </button>
  );
}
