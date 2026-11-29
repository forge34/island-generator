import { fbm2D, hashSeed, ridgedFbm2D, smoothstep } from './noise';
import { erodeHeightmap } from './erosion';
import { carveRivers } from './rivers';
import { classifyBiomes } from './biomes';
import type { Island, IslandParams } from '../types';

/**
 * Generate a square island heightmap with biomes and rivers.
 *
 * The shape comes from three layers combined:
 *   1. fractal noise — rolling hills and fine detail
 *   2. ridged noise — mountain ranges, revealed by a low-frequency mask
 *   3. a radial falloff — pulls elevation down toward the edges so the land
 *      is surrounded by ocean instead of filling the whole map
 *
 * The coastline is made organic by warping the coordinates with a second
 * noise field before the falloff is applied. Heights are then eroded, carved
 * by rivers and finally classified into biomes. Nothing here knows about the
 * canvas or the UI, so any renderer can consume the result.
 */

function normalize(heights: Float32Array): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < heights.length; i++) {
    const h = heights[i] as number;
    if (h < min) min = h;
    if (h > max) max = h;
  }
  const range = max - min || 1;
  for (let i = 0; i < heights.length; i++) {
    heights[i] = ((heights[i] as number) - min) / range;
  }
  return { min, max };
}

export function generateIsland({
  seed = 'archipelago',
  size = 512,
  seaLevel = 0.45,
  octaves = 6,
}: Partial<IslandParams> = {}): Island {
  const numericSeed = typeof seed === 'number' ? seed >>> 0 : hashSeed(seed);
  const heights = new Float32Array(size * size);
  const inv = 1 / size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Normalised coordinates centred on the map: -0.5 .. 0.5.
      const nx = x * inv - 0.5;
      const ny = y * inv - 0.5;

      // Warp the sampling position so the coastline is ragged, not circular.
      const warp = 0.12;
      const wx = nx + (fbm2D(nx * 2.5 + 5.2, ny * 2.5 + 1.3, numericSeed + 7, { octaves: 3 }) - 0.5) * 2 * warp;
      const wy = ny + (fbm2D(nx * 2.5 - 3.1, ny * 2.5 + 4.7, numericSeed + 13, { octaves: 3 }) - 0.5) * 2 * warp;

      // Radial falloff: 1 at the centre, 0 at the map edge.
      const distance = Math.min(Math.sqrt(wx * wx + wy * wy) / 0.5, 1);
      const falloff = 1 - Math.pow(distance, 2.2);

      // Rolling base terrain plus mountain ranges where the mask allows them.
      const base = Math.pow(
        fbm2D(nx * 4 + 100, ny * 4 + 100, numericSeed, { octaves }),
        1.1,
      );
      const mountainMask = smoothstep(
        0.42,
        0.72,
        fbm2D(nx * 1.7 - 8.3, ny * 1.7 + 6.1, numericSeed + 31, { octaves: 3 }),
      );
      const ridges = ridgedFbm2D(nx * 6.5 + 22.5, ny * 6.5 - 17.5, numericSeed + 53, { octaves });

      heights[y * size + x] = (base * 0.78 + ridges * mountainMask * 0.55) * falloff;
    }
  }

  const { min, max } = normalize(heights);

  // Weather the terrain, then let water cut channels into it.
  erodeHeightmap(heights, size, numericSeed);

  const moisture = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x * inv - 0.5;
      const ny = y * inv - 0.5;
      const wet = fbm2D(nx * 3.2 + 31.7, ny * 3.2 - 12.4, numericSeed + 29, { octaves: 3 });
      const i = y * size + x;
      const dryHighGround = 1 - (heights[i] as number);
      moisture[i] = Math.min(1, Math.max(0, wet * 0.7 + dryHighGround * 0.3));
    }
  }

  const rivers = carveRivers(heights, moisture, size, seaLevel, numericSeed);
  normalize(heights);

  const biomes = classifyBiomes(heights, moisture, size, seaLevel);

  return { seed, numericSeed, size, seaLevel, heights, moisture, biomes, rivers, min, max };
}
