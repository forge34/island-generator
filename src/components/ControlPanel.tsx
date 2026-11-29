import { ISLAND_SIZES, type IslandSize } from '../types';
import { StatusBar } from './StatusBar';

interface ControlPanelProps {
  seed: string;
  size: IslandSize;
  seaLevel: number;
  status: string;
  onSeedChange: (seed: string) => void;
  onSizeChange: (size: IslandSize) => void;
  onSeaLevelChange: (seaLevel: number) => void;
  onRandomize: () => void;
  onGenerate: () => void;
  onDownload: () => void;
}

export function ControlPanel({
  seed,
  size,
  seaLevel,
  status,
  onSeedChange,
  onSizeChange,
  onSeaLevelChange,
  onRandomize,
  onGenerate,
  onDownload,
}: ControlPanelProps) {
  const seaPercent = Math.round(seaLevel * 100);

  return (
    <aside className="panel">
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

      <div className="actions">
        <button type="button" className="primary" onClick={onGenerate}>
          Generate
        </button>
        <button type="button" onClick={onDownload}>
          Download PNG
        </button>
      </div>

      <StatusBar text={status} />
    </aside>
  );
}
