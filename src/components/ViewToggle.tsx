import type { ViewMode } from '../types';

interface ViewToggleProps {
  view: ViewMode;
  onChange: (view: ViewMode) => void;
}

const OPTIONS: ReadonlyArray<{ value: ViewMode; label: string }> = [
  { value: '2d', label: '2D map' },
  { value: '3d', label: '3D island' },
];

export function ViewToggle({ view, onChange }: ViewToggleProps) {
  return (
    <div className="view-toggle" role="group" aria-label="View mode">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className={view === option.value ? 'active' : undefined}
          aria-pressed={view === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
