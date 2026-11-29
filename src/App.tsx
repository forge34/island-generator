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
import { FullscreenHud } from './components/three/FullscreenHud';
import { useFullscreen } from './hooks/useFullscreen';
import { readHash, writeHash } from './hooks/useHashState';
import { useIsland } from './hooks/useIsland';
import { randomSeedString } from './terrain/noise';
import {
  DEFAULT_CAMERA_MODE,
  DEFAULT_PARAMS,
  DEFAULT_QUALITY,
  DEFAULT_SEED,
  type CameraMode,
  type IslandSize,
  type Quality,
  type ViewMode,
} from './types';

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
  const [view, setView] = useState<ViewMode>(initialHash?.view ?? '2d');
  const [quality, setQuality] = useState<Quality>(initialHash?.quality ?? DEFAULT_QUALITY);
  const [cameraMode, setCameraMode] = useState<CameraMode>(
    initialHash?.mode ?? DEFAULT_CAMERA_MODE,
  );

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const fullscreen = useFullscreen(sceneRef, view === '3d');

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
    writeHash(params, view, quality, cameraMode);
  }, [params, view, quality, cameraMode]);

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
          view={view}
          quality={quality}
          cameraMode={cameraMode}
          status={status}
          canDownload={view === '2d'}
          onSeedChange={setSeedInput}
          onSizeChange={setSize}
          onSeaLevelChange={setSeaLevel}
          onViewChange={setView}
          onQualityChange={setQuality}
          onCameraModeChange={setCameraMode}
          onRandomize={handleRandomize}
          onGenerate={commitSeed}
          onDownload={handleDownload}
          onFullscreen={fullscreen.toggle}
        />
        <figure className={`canvas-wrap${view === '3d' ? ' is-3d' : ''}`}>
          {view === '2d' ? (
            <IslandCanvas island={island} canvasRef={canvasRef} />
          ) : (
            <div
              ref={sceneRef}
              className={`viewport${fullscreen.isFullscreen ? ' is-fullscreen' : ''}`}
            >
              <Suspense fallback={<div className="viewport-loading">Loading 3D…</div>}>
                <Scene3D island={island} quality={quality} mode={cameraMode} />
              </Suspense>
              {fullscreen.isFullscreen && (
                <FullscreenHud
                  seed={String(island.seed)}
                  seaLevel={seaLevel}
                  quality={quality}
                  cameraMode={cameraMode}
                  onSeaLevelChange={setSeaLevel}
                  onQualityChange={setQuality}
                  onCameraModeChange={setCameraMode}
                  onExit={fullscreen.exit}
                />
              )}
            </div>
          )}
        </figure>
      </section>
    </main>
  );
}
