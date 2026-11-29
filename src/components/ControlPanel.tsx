import { ISLAND_SIZES, type IslandSize, type ViewMode } from '../types';
import { StatusBar } from './StatusBar';
import { ViewToggle } from './ViewToggle';

interface ControlPanelProps {
  seed: string;
  size: IslandSize;
  seaLevel: number;
  view: ViewMode;
  shading: boolean;
  status: string;
  canDownload: boolean;
  onSeedChange: (seed: string) => void;
  onSizeChange: (size: IslandSize) => void;
  onSeaLevelChange: (seaLevel: number) => void;
  onShadingChange: (shading: boolean) => void;
  onViewChange: (view: ViewMode) => void;
  onRandomize: () => void;
  onGenerate: () => void;
  onDownload: () => void;
  onExportJSON: () => void;
  onExportRaw: () => void;
}

export function ControlPanel({
  seed,
  size,
  seaLevel,
  view,
  shading,
  status,
  canDownload,
  onSeedChange,
  onSizeChange,
  onSeaLevelChange,
  onShadingChange,
  onViewChange,
  onRandomize,
  onGenerate,
  onDownload,
  onExportJSON,
  onExportRaw,
}: ControlPanelProps) {
  const seaPercent = Math.round(seaLevel * 100);

  return (
    <aside className="panel">
      <ViewToggle view={view} onChange={onViewChange} />

      <label className="field">
        <span className="field-label">Seed</span>
        <div className="seed-row">
          <input
            type="text"
            value={seed}
            onChange={(event) => onSeedChange(event.target.value)}
            spellCheck={false}
            autoComplete="off"
          />
          <button type="button" onClick={onRandomize} title="Random seed" aria-label="Random seed">
            🎲
          </button>
        </div>
      </label>

      <label className="field">
        <span className="field-label">Size</span>
        <select
          value={size}
          onChange={(event) => onSizeChange(Number(event.target.value) as IslandSize)}
        >
          {ISLAND_SIZES.map((option) => (
            <option key={option} value={option}>
              {option} × {option}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span className="field-label">
          Sea level <output>{seaPercent}%</output>
        </span>
        <input
          type="range"
          min={20}
          max={80}
          step={1}
          value={seaPercent}
          onChange={(event) => onSeaLevelChange(Number(event.target.value) / 100)}
        />
      </label>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={shading}
          disabled={view === '3d'}
          onChange={(event) => onShadingChange(event.target.checked)}
        />
        <span>Hillshading (2D)</span>
      </label>

      <div className="actions">
        <button type="button" className="primary" onClick={onGenerate}>
          Generate
        </button>
        <button
          type="button"
          onClick={onDownload}
          disabled={!canDownload}
          title={canDownload ? undefined : 'PNG export is available in the 2D view'}
        >
          Download PNG
        </button>
      </div>

      <div className="actions">
        <button type="button" onClick={onExportJSON}>
          Export JSON
        </button>
        <button type="button" onClick={onExportRaw}>
          Export RAW
        </button>
      </div>

      {view === '3d' && (
        <p className="hint">Orbit: drag · Pan: WASD · Zoom: scroll</p>
      )}

      <StatusBar text={status} />
    </aside>
  );
}
