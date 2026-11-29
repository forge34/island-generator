import {
  DEFAULT_PARAMS,
  ISLAND_SIZES,
  SEA_LEVEL_MAX,
  SEA_LEVEL_MIN,
  type IslandParams,
  type IslandSize,
} from '../types';

/** Read island parameters from the URL hash, or null when absent/invalid. */
export function readHash(): IslandParams | null {
  const params = new URLSearchParams(window.location.hash.slice(1));
  if (!params.has('seed')) return null;

  const size = Number(params.get('size'));
  const sea = Number(params.get('sea'));

  return {
    seed: params.get('seed') || DEFAULT_PARAMS.seed,
    size: (ISLAND_SIZES as readonly number[]).includes(size)
      ? (size as IslandSize)
      : DEFAULT_PARAMS.size,
    seaLevel: Number.isFinite(sea)
      ? Math.min(SEA_LEVEL_MAX, Math.max(SEA_LEVEL_MIN, sea / 100))
      : DEFAULT_PARAMS.seaLevel,
  };
}

/** Encode island parameters into the URL hash so links are shareable. */
export function writeHash({ seed, size, seaLevel }: IslandParams): void {
  const params = new URLSearchParams({
    seed: String(seed),
    size: String(size),
    sea: String(Math.round(seaLevel * 100)),
  });
  window.history.replaceState(null, '', `#${params.toString()}`);
}
