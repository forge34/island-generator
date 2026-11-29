import { useMemo } from 'react';
import { generateIsland } from '../terrain/island';
import type { Island, IslandParams } from '../types';

export interface UseIslandResult {
  island: Island;
  /** Time spent generating the heightmap, in milliseconds. */
  generationMs: number;
}

/**
 * Derive an island from parameters.
 *
 * Heights are memoised on seed/size/octaves only. Sea level just changes the
 * colour mapping, so moving the slider re-renders without regenerating.
 */
export function useIsland({ seed, size, seaLevel, octaves }: IslandParams): UseIslandResult {
  const generated = useMemo(() => {
    const started = performance.now();
    const base = generateIsland({ seed, size, octaves });
    return { base, generationMs: performance.now() - started };
  }, [seed, size, octaves]);

  const island = useMemo<Island>(
    () => ({ ...generated.base, seaLevel }),
    [generated, seaLevel],
  );

  return { island, generationMs: generated.generationMs };
}
