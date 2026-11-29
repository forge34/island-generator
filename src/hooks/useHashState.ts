import {
  DEFAULT_PARAMS,
  ISLAND_SIZES,
  SEA_LEVEL_MAX,
  SEA_LEVEL_MIN,
  type IslandParams,
  type IslandSize,
  type ViewMode,
} from '../types';

export interface HashState {
  params: IslandParams;
  view: ViewMode;
}

/** Read island parameters and the view mode from the URL hash. */
export function readHash(): HashState | null {
  const params = new URLSearchParams(window.location.hash.slice(1));
  if (!params.has('seed')) return null;

  const size = Number(params.get('size'));
  const sea = Number(params.get('sea'));

  return {
    params: {
      seed: params.get('seed') || DEFAULT_PARAMS.seed,
      size: (ISLAND_SIZES as readonly number[]).includes(size)
        ? (size as IslandSize)
        : DEFAULT_PARAMS.size,
      seaLevel: Number.isFinite(sea)
        ? Math.min(SEA_LEVEL_MAX, Math.max(SEA_LEVEL_MIN, sea / 100))
        : DEFAULT_PARAMS.seaLevel,
    },
    view: params.get('view') === '3d' ? '3d' : '2d',
  };
}

/** Encode island parameters and view mode into the URL hash. */
export function writeHash({ seed, size, seaLevel }: IslandParams, view: ViewMode): void {
  const params = new URLSearchParams({
    seed: String(seed),
    size: String(size),
    sea: String(Math.round(seaLevel * 100)),
    view,
  });
  window.history.replaceState(null, '', `#${params.toString()}`);
}
