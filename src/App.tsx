import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ControlPanel } from './components/ControlPanel';
import { IslandCanvas } from './components/IslandCanvas';
import { readHash, writeHash } from './hooks/useHashState';
import { useIsland } from './hooks/useIsland';
import { randomSeedString } from './terrain/noise';
import { DEFAULT_PARAMS, DEFAULT_SEED, type IslandSize } from './types';

const SEED_DEBOUNCE_MS = 250;

export function App() {
  const initial = useMemo(() => readHash() ?? DEFAULT_PARAMS, []);

  // The input is immediate; the committed seed trails it while typing.
  const [seedInput, setSeedInput] = useState(() => String(initial.seed));
  const [seed, setSeed] = useState(() => String(initial.seed));
  const [size, setSize] = useState<IslandSize>(initial.size);
  const [seaLevel, setSeaLevel] = useState(initial.seaLevel);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (seedInput === seed) return;
    const timer = window.setTimeout(() => {
      const trimmed = seedInput.trim();
      if (!trimmed) {
        setSeed(DEFAULT_SEED);
        setSeedInput(DEFAULT_SEED);
        return;
      }
      setSeed(trimmed);
    }, SEED_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [seedInput, seed]);

  const commitSeed = useCallback(() => {
    const next = seedInput.trim() || DEFAULT_SEED;
    setSeed(next);
    setSeedInput(next);
  }, [seedInput]);

  const params = useMemo(() => ({ seed, size, seaLevel }), [seed, size, seaLevel]);
  const { island, generationMs } = useIsland(params);

  useEffect(() => {
    writeHash(params);
  }, [params]);

  const handleRandomize = useCallback(() => {
    const next = randomSeedString();
    setSeedInput(next);
    setSeed(next);
  }, []);

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `island-${island.seed}-${island.size}.png`;
      link.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  }, [island.seed, island.size]);

  const status = `Seed "${island.seed}" · ${island.size} × ${island.size} · ${Math.round(generationMs)} ms`;

  return (
    <main className="app">
      <header className="app-header">
        <h1>Island Generator</h1>
        <p className="tagline">Procedural heightmap islands — seeded and reproducible.</p>
      </header>

      <section className="workspace">
        <ControlPanel
          seed={seedInput}
          size={size}
          seaLevel={seaLevel}
          status={status}
          onSeedChange={setSeedInput}
          onSizeChange={setSize}
          onSeaLevelChange={setSeaLevel}
          onRandomize={handleRandomize}
          onGenerate={commitSeed}
          onDownload={handleDownload}
        />
        <figure className="canvas-wrap">
          <IslandCanvas island={island} canvasRef={canvasRef} />
        </figure>
      </section>
    </main>
  );
}
