import { fbm2D, hashSeed } from './noise';
import { walkabilityAt } from './walkability';
import type { Island, IslandParams } from '../types';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Generate a square island heightmap.
 *
 * The shape comes from two layers combined:
 *   1. fractal noise — the terrain itself, with rolling hills and detail
 *   2. a radial falloff — pulls elevation down toward the edges so the land
 *      is surrounded by ocean instead of filling the whole map
 *
 * The coastline is made organic by warping the coordinates with a second
 * noise field before the falloff is applied. A seeded walkability field flattens
 * selected regions into gentle plains so there is room to explore on foot.
 */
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
      const wx = nx + (fbm2D(nx * 2.5 + 5.2, ny * 2.5 + 1.3, numericSeed + 7) - 0.5) * 2 * warp;
      const wy = ny + (fbm2D(nx * 2.5 - 3.1, ny * 2.5 + 4.7, numericSeed + 13) - 0.5) * 2 * warp;

      // Radial falloff: 1 at the centre, 0 at the map edge.
      const distance = Math.min(Math.sqrt(wx * wx + wy * wy) / 0.5, 1);
      const falloff = 1 - Math.pow(distance, 2.2);

      // Base terrain. In walkable regions the fine detail is blended back
      // toward a low-octave version of the same field, leaving broad gentle
      // plains and corridors between the rougher hills.
      const coarseOctaves = Math.max(1, Math.min(3, octaves));
      const coarse = fbm2D(nx * 4 + 100, ny * 4 + 100, numericSeed, { octaves: coarseOctaves });
      const detail = fbm2D(nx * 4 + 100, ny * 4 + 100, numericSeed, { octaves });
      const walkable = walkabilityAt(nx, ny, numericSeed);
      // Keep some fine detail even in plains: a full blend would create flat
      // max-height plateaus that the palette renders as unnatural white slabs.
      const blended = lerp(detail, coarse, walkable * 0.55);
      const terrain = Math.pow(blended, 1.1);

      heights[y * size + x] = terrain * falloff;
    }
  }

  // Normalise to [0, 1] so sea level is comparable across seeds.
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

  return { seed, numericSeed, size, seaLevel, heights, min, max };
}
