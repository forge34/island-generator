import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ControlPanel } from './components/ControlPanel';
import { IslandCanvas } from './components/IslandCanvas';
import { downloadBlob, islandToJSON, islandToRaw } from './exporters/heightmap';
import { readHash, writeHash } from './hooks/useHashState';
import { useIsland } from './hooks/useIsland';
import { randomSeedString } from './terrain/noise';
import { DEFAULT_PARAMS, DEFAULT_SEED, type IslandSize } from './types';

// Three.js is only downloaded when the 3D view is first opened.
const Scene3D = lazy(() =>
  import('./components/three/Scene3D').then((module) => ({ default: module.Scene3D })),
);

const SEED_DEBOUNCE_MS = 250;

export function App() {
  const initialHash = useMemo(() => readHash(), []);
  const initial = initialHash?.params ?? DEFAULT_PARAMS;

  // The input is immediate; the committed seed trails it while typing.
  const [seedInput, setSeedInput] = useState(() => String(initial.seed));
  const [seed, setSeed] = useState(() => String(initial.seed));
  const [size, setSize] = useState<IslandSize>(initial.size);
  const [seaLevel, setSeaLevel] = useState(initial.seaLevel);
  const [view, setView] = useState(initialHash?.view ?? '2d');
  const [shading, setShading] = useState(true);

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
    writeHash(params, view);
  }, [params, view]);

  const handleRandomize = useCallback(() => {
    const next = randomSeedString();
    setSeedInput(next);
    setSeed(next);
  }, []);

  const fileBase = `island-${island.seed}-${island.size}`;

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${fileBase}.png`;
      link.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  }, [fileBase]);

  const handleExportJSON = useCallback(() => {
    downloadBlob(new Blob([islandToJSON(island)], { type: 'application/json' }), `${fileBase}.json`);
  }, [island, fileBase]);

  const handleExportRaw = useCallback(() => {
    downloadBlob(islandToRaw(island), `${fileBase}.raw`);
  }, [island, fileBase]);

  const riverCount = useMemo(() => {
    let count = 0;
    for (let i = 0; i < island.rivers.length; i++) {
      if (island.rivers[i] === 1) count++;
    }
    return count;
  }, [island]);

  const status =
    `Seed "${island.seed}" · ${island.size} × ${island.size} · ` +
    `${Math.round(generationMs)} ms · ${riverCount} river cells`;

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
          view={view}
          shading={shading}
          status={status}
          canDownload={view === '2d'}
          onSeedChange={setSeedInput}
          onSizeChange={setSize}
          onSeaLevelChange={setSeaLevel}
          onShadingChange={setShading}
          onViewChange={setView}
          onRandomize={handleRandomize}
          onGenerate={commitSeed}
          onDownload={handleDownload}
          onExportJSON={handleExportJSON}
          onExportRaw={handleExportRaw}
        />
        <figure className={`canvas-wrap${view === '3d' ? ' is-3d' : ''}`}>
          {view === '2d' ? (
            <IslandCanvas island={island} canvasRef={canvasRef} shading={shading} />
          ) : (
            <div className="viewport">
              <Suspense fallback={<div className="viewport-loading">Loading 3D…</div>}>
                <Scene3D island={island} />
              </Suspense>
            </div>
          )}
        </figure>
      </section>
    </main>
  );
}
