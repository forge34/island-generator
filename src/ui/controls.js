import { randomSeedString } from '../terrain/noise.js';

export const DEFAULT_STATE = {
  seed: 'archipelago',
  size: 512,
  seaLevel: 0.45,
};

/**
 * Bind the control panel to a callback and expose the current state.
 *
 * The controls own the form state; every user edit is normalised and handed
 * to `onChange` so the caller only has to generate and render.
 */
export function createControls({ onChange }) {
  const els = {
    seed: document.querySelector('#seed'),
    size: document.querySelector('#size'),
    seaLevel: document.querySelector('#seaLevel'),
    seaLevelValue: document.querySelector('#seaLevelValue'),
    randomize: document.querySelector('#randomize'),
    generate: document.querySelector('#generate'),
  };

  const state = { ...DEFAULT_STATE };

  function sync() {
    els.seed.value = String(state.seed);
    els.size.value = String(state.size);
    const percent = Math.round(state.seaLevel * 100);
    els.seaLevel.value = String(percent);
    els.seaLevelValue.textContent = `${percent}%`;
  }

  function readFromInputs() {
    state.seed = els.seed.value.trim() || DEFAULT_STATE.seed;
    state.size = Number(els.size.value);
    state.seaLevel = Number(els.seaLevel.value) / 100;
    sync();
    return { ...state };
  }

  function setState(next, { silent = false } = {}) {
    Object.assign(state, next);
    sync();
    if (!silent) onChange({ ...state });
  }

  // Regenerating on every keystroke would stutter, so debounce the seed field.
  let seedTimer;
  els.seed.addEventListener('input', () => {
    clearTimeout(seedTimer);
    seedTimer = setTimeout(() => onChange(readFromInputs()), 250);
  });
  els.size.addEventListener('change', () => onChange(readFromInputs()));
  els.seaLevel.addEventListener('input', () => onChange(readFromInputs()));
  els.randomize.addEventListener('click', () => setState({ seed: randomSeedString() }));
  els.generate.addEventListener('click', () => onChange(readFromInputs()));

  sync();

  return {
    getState: () => ({ ...state }),
    setState,
    els,
  };
}
