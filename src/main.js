import { generateIsland } from './terrain/island.js';
import { renderHeightmap } from './renderers/canvas2d.js';
import { createControls, DEFAULT_STATE } from './ui/controls.js';

const canvas = document.querySelector('#island');
const status = document.querySelector('#status');
const downloadButton = document.querySelector('#download');

const VALID_SIZES = [256, 512, 1024];

let current = null;

const controls = createControls({ onChange: generate });

function generate(state) {
  const started = performance.now();

  // Sea level only affects the colour mapping, not the terrain, so reuse the
  // existing heightmap while the seed and size are unchanged.
  const canReuse = current && current.seed === state.seed && current.size === state.size;
  if (canReuse) {
    current = { ...current, seaLevel: state.seaLevel };
  } else {
    current = generateIsland(state);
  }

  renderHeightmap(canvas, current);
  const elapsed = Math.round(performance.now() - started);

  status.textContent = `Seed "${current.seed}" · ${current.size} × ${current.size} · ${elapsed} ms`;
  writeHash(current);
}

/** Keep the current island in the URL so the link is shareable. */
function writeHash({ seed, size, seaLevel }) {
  const params = new URLSearchParams({
    seed: String(seed),
    size: String(size),
    sea: String(Math.round(seaLevel * 100)),
  });
  history.replaceState(null, '', `#${params.toString()}`);
}

function readHash() {
  const params = new URLSearchParams(location.hash.slice(1));
  if (!params.has('seed')) return null;

  const size = Number(params.get('size'));
  const sea = Number(params.get('sea'));

  return {
    seed: params.get('seed') || DEFAULT_STATE.seed,
    size: VALID_SIZES.includes(size) ? size : DEFAULT_STATE.size,
    seaLevel: Number.isFinite(sea)
      ? Math.min(0.8, Math.max(0.2, sea / 100))
      : DEFAULT_STATE.seaLevel,
  };
}

const fromHash = readHash();
if (fromHash) controls.setState(fromHash, { silent: true });
generate(controls.getState());

downloadButton.addEventListener('click', () => {
  if (!current) return;
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `island-${current.seed}-${current.size}.png`;
    link.click();
    URL.revokeObjectURL(url);
  }, 'image/png');
});
