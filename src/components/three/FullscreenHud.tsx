import { QUALITY_LEVELS, type CameraMode, type Quality } from '../../types';

interface FullscreenHudProps {
  seed: string;
  seaLevel: number;
  quality: Quality;
  cameraMode: CameraMode;
  onSeaLevelChange: (seaLevel: number) => void;
  onQualityChange: (quality: Quality) => void;
  onCameraModeChange: (mode: CameraMode) => void;
  onExit: () => void;
}

/** Minimal controls overlaid on the fullscreen 3D viewport. */
export function FullscreenHud({
  seed,
  seaLevel,
  quality,
  cameraMode,
  onSeaLevelChange,
  onQualityChange,
  onCameraModeChange,
  onExit,
}: FullscreenHudProps) {
  const seaPercent = Math.round(seaLevel * 100);

  return (
    <div className="hud">
      <div className="hud-top">
        <span className="hud-pill">Seed: {seed}</span>
        <div className="hud-actions">
          <button
            type="button"
            className={`hud-button${cameraMode === 'walk' ? ' active' : ''}`}
            aria-pressed={cameraMode === 'walk'}
            onClick={() => onCameraModeChange(cameraMode === 'walk' ? 'orbit' : 'walk')}
          >
            Walking: {cameraMode === 'walk' ? 'on' : 'off'}
          </button>
          <button type="button" className="hud-button" onClick={onExit}>
            Exit fullscreen (Esc)
          </button>
        </div>
      </div>
      <div className="hud-bottom">
        <label className="hud-pill hud-field">
          <span>Sea level {seaPercent}%</span>
          <input
            type="range"
            min={20}
            max={80}
            step={1}
            value={seaPercent}
            onChange={(event) => onSeaLevelChange(Number(event.target.value) / 100)}
          />
        </label>
        <label className="hud-pill hud-field">
          <span>Quality</span>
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
        <span className="hud-pill hud-help">
          {cameraMode === 'walk'
            ? 'F fullscreen · WASD walk · Shift sprint · click to look · Esc releases'
            : 'F fullscreen · drag orbit · WASD pan · scroll zoom'}
        </span>
      </div>
    </div>
  );
}
