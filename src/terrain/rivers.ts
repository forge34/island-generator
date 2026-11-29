/**
 * River carving.
 *
 * Water particles start on high, moist ground and run downhill to the sea.
 * Cells that many particles pass through become river channels, which are then
 * widened slightly and carved into the heightmap. The result is a `Uint8Array`
 * mask the renderer can use to tint the channels blue.
 */

import { mulberry32 } from './noise';

export function carveRivers(
  heights: Float32Array,
  moisture: Float32Array,
  size: number,
  seaLevel: number,
  seed: number,
): Uint8Array {
  const random = mulberry32(seed ^ 0x85ebca6b);
  const flow = new Float32Array(size * size);
  const particles = Math.min(12000, size * 10);

  for (let p = 0; p < particles; p++) {
    let x = 1;
    let y = 1;

    // Prefer a source that is high enough and wet enough to feed a river.
    for (let attempt = 0; attempt < 12; attempt++) {
      x = 1 + Math.floor(random() * (size - 2));
      y = 1 + Math.floor(random() * (size - 2));
      const i = y * size + x;
      if (heights[i] > seaLevel + 0.12 && (moisture[i] as number) > 0.3) break;
    }

    for (let step = 0; step < size; step++) {
      const i = y * size + x;
      flow[i] = (flow[i] as number) + 1;
      if ((heights[i] as number) <= seaLevel) break;

      let bestX = x;
      let bestY = y;
      let bestHeight = heights[i] as number;

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
          const nh = heights[ny * size + nx] as number;
          // The small random tie-break keeps parallel channels from snapping
          // onto the exact same pixel-perfect line.
          if (nh < bestHeight - 1e-6 || (Math.abs(nh - bestHeight) <= 1e-6 && random() < 0.35)) {
            bestHeight = nh;
            bestX = nx;
            bestY = ny;
          }
        }
      }

      if (bestX === x && bestY === y) break;
      x = bestX;
      y = bestY;
    }
  }

  let maxFlow = 0;
  for (let i = 0; i < flow.length; i++) {
    if ((flow[i] as number) > maxFlow) maxFlow = flow[i] as number;
  }

  const rivers = new Uint8Array(size * size);
  if (maxFlow === 0) return rivers;

  const threshold = maxFlow * 0.06;
  const depths = new Float32Array(size * size);

  for (let i = 0; i < depths.length; i++) {
    const f = flow[i] as number;
    if (f < threshold || (heights[i] as number) <= seaLevel) continue;
    depths[i] = Math.min(0.045, Math.pow(f / maxFlow, 0.6) * 0.05);
  }

  // Carve the channel and its immediate neighbours so rivers stay visible
  // even when a large map is scaled down in the browser.
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const i = y * size + x;
      const depth = depths[i] as number;
      if (depth <= 0) continue;

      const floor = seaLevel * 0.55;
      heights[i] = Math.max(floor, (heights[i] as number) - depth);
      rivers[i] = 1;

      const neighbours = [i - 1, i + 1, i - size, i + size];
      for (const ni of neighbours) {
        if ((depths[ni] as number) > 0 || (heights[ni] as number) <= seaLevel) continue;
        heights[ni] = Math.max(floor, (heights[ni] as number) - depth * 0.45);
        rivers[ni] = 1;
      }
    }
  }

  return rivers;
}
