import {
  ISLAND_SIZES,
  QUALITY_LEVELS,
  type CameraMode,
  type IslandSize,
  type Quality,
  type ViewMode,
} from '../types';
import { StatusBar } from './StatusBar';
import { ViewToggle } from './ViewToggle';

interface ControlPanelProps {
  seed: string;
  size: IslandSize;
  seaLevel: number;
  view: ViewMode;
  quality: Quality;
  cameraMode: CameraMode;
  status: string;
  canDownload: boolean;
  onSeedChange: (seed: string) => void;
  onSizeChange: (size: IslandSize) => void;
  onSeaLevelChange: (seaLevel: number) => void;
  onViewChange: (view: ViewMode) => void;
  onQualityChange: (quality: Quality) => void;
  onCameraModeChange: (mode: CameraMode) => void;
  onRandomize: () => void;
  onGenerate: () => void;
  onDownload: () => void;
  onFullscreen: () => void;
}

export function ControlPanel({
  seed,
  size,
  seaLevel,
  view,
  quality,
  cameraMode,
  status,
  canDownload,
  onSeedChange,
  onSizeChange,
  onSeaLevelChange,
  onViewChange,
  onQualityChange,
  onCameraModeChange,
  onRandomize,
  onGenerate,
  onDownload,
  onFullscreen,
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

      {view === '3d' && (
        <label className="field">
          <span className="field-label">Quality</span>
          <select
            value={quality}
            onChange={(event) => onQualityChange(event.target.value as Quality)}
          >
            {QUALITY_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level.charAt(0).toUpperCase() + level.slice(1)}
              </option>
            ))}
          </select>
        </label>
      )}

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

      {view === '3d' && (
        <>
          <button
            type="button"
            className={`mode-button${cameraMode === 'walk' ? ' active' : ''}`}
            aria-pressed={cameraMode === 'walk'}
            onClick={() => onCameraModeChange(cameraMode === 'walk' ? 'orbit' : 'walk')}
          >
            Walking: {cameraMode === 'walk' ? 'on' : 'off'}
          </button>
          <button type="button" className="fullscreen-button" onClick={onFullscreen}>
            Fullscreen (F)
          </button>
          <p className="hint">
            {cameraMode === 'walk'
              ? 'Walk: WASD · Shift sprint · click canvas to look · drag also works · Esc releases'
              : 'Orbit: drag · Pan: WASD · Zoom: scroll'}
          </p>
        </>
      )}

      <StatusBar text={status} />
    </aside>
  );
}
