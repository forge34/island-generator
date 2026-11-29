import { fbm2D } from '../../terrain/noise';
import type { Island } from '../../types';
import { WORLD_SIZE } from './constants';
import { sampleHeight } from './terrain';

/**
 * Terrain classification for scattering props.
 *
 * Pure and framework-free: biome decisions come from the same heightmap the
 * terrain and 2D map use, plus a seeded moisture field. The same island seed
 * therefore always produces the same biome layout.
 */

export type Biome = 'ocean' | 'beach' | 'grass' | 'forest' | 'rock' | 'snow';

/** Gradient magnitude of the heightmap in world units. */
export function sampleSlope(
  island: Island,
  worldX: number,
  worldZ: number,
  worldSize = WORLD_SIZE,
): number {
  const step = Math.max(worldSize / island.size, 0.25);
  const left = sampleHeight(island, worldX - step, worldZ, worldSize);
  const right = sampleHeight(island, worldX + step, worldZ, worldSize);
  const up = sampleHeight(island, worldX, worldZ - step, worldSize);
  const down = sampleHeight(island, worldX, worldZ + step, worldSize);

  return Math.hypot((right - left) / (2 * step), (down - up) / (2 * step));
}

/** Smooth, seeded moisture field in [0, 1]. */
export function sampleMoisture(island: Island, worldX: number, worldZ: number): number {
  return fbm2D(worldX / 55 + 11.3, worldZ / 55 - 7.1, island.numericSeed ^ 0x51ed270b, {
    octaves: 4,
    gain: 0.55,
  });
}

/** Classify a world-space point into a terrain biome. */
export function classifyBiome(
  island: Island,
  worldX: number,
  worldZ: number,
  worldSize = WORLD_SIZE,
): Biome {
  const height = sampleHeight(island, worldX, worldZ, worldSize);
  if (height < island.seaLevel) return 'ocean';

  const elevation = (height - island.seaLevel) / Math.max(1 - island.seaLevel, 1e-6);
  const slope = sampleSlope(island, worldX, worldZ, worldSize);
  const moisture = sampleMoisture(island, worldX, worldZ);

  if (elevation < 0.035) return 'beach';
  if (elevation > 0.82) return 'snow';
  if (slope > 0.055 || elevation > 0.66) return 'rock';
  if (moisture > 0.46 && elevation < 0.55 && slope < 0.035) return 'forest';
  return 'grass';
}
