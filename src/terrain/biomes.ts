/**
 * Biome classification.
 *
 * Biomes use elevation, slope and a seeded moisture field, so the same island
 * always grows the same forests, deserts and snow caps.
 */

import { BIOMES, type Biome } from '../types';

const OCEAN = BIOMES.indexOf('ocean');

export function classifyBiomes(
  heights: Float32Array,
  moisture: Float32Array,
  size: number,
  seaLevel: number,
): Uint8Array {
  const biomes = new Uint8Array(size * size);
  // Keep apparent slope comparable across the three supported resolutions.
  const slopeScale = (size / 512) * 6;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const height = heights[i] as number;

      if (height < seaLevel) {
        biomes[i] = OCEAN;
        continue;
      }

      const left = heights[y * size + Math.max(0, x - 1)] as number;
      const right = heights[y * size + Math.min(size - 1, x + 1)] as number;
      const up = heights[Math.max(0, y - 1) * size + x] as number;
      const down = heights[Math.min(size - 1, y + 1) * size + x] as number;
      const slope = Math.hypot(right - left, down - up) * slopeScale;
      const wet = moisture[i] as number;

      let biome: Biome;
      if (height < seaLevel + 0.04) biome = 'beach';
      else if (height > 0.9) biome = 'snow';
      else if (slope > 0.65 || height > 0.76) biome = 'rock';
      else if (wet < 0.3 && height > seaLevel + 0.1) biome = 'desert';
      else if (wet > 0.55) biome = 'forest';
      else biome = 'grass';

      biomes[i] = BIOMES.indexOf(biome);
    }
  }

  return biomes;
}
