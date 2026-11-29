import {
  DEFAULT_PARAMS,
  DEFAULT_QUALITY,
  ISLAND_SIZES,
  QUALITY_LEVELS,
  SEA_LEVEL_MAX,
  SEA_LEVEL_MIN,
  type IslandParams,
  type IslandSize,
  type Quality,
  type ViewMode,
} from '../types';

export interface HashState {
  params: IslandParams;
  view: ViewMode;
  quality: Quality;
}

/** Read island parameters, view mode and quality from the URL hash. */
export function readHash(): HashState | null {
  const params = new URLSearchParams(window.location.hash.slice(1));
  if (!params.has('seed')) return null;

  const size = Number(params.get('size'));
  const sea = Number(params.get('sea'));
  const quality = params.get('quality') as Quality | null;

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
    quality: quality && QUALITY_LEVELS.includes(quality) ? quality : DEFAULT_QUALITY,
  };
}

/** Encode island parameters, view mode and quality into the URL hash. */
export function writeHash(
  { seed, size, seaLevel }: IslandParams,
  view: ViewMode,
  quality: Quality,
): void {
  const params = new URLSearchParams({
    seed: String(seed),
    size: String(size),
    sea: String(Math.round(seaLevel * 100)),
    view,
    quality,
  });
  window.history.replaceState(null, '', `#${params.toString()}`);
}
