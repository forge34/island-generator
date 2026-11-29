/** Export helpers for generated heightmap data. */

import { BIOMES, type Island } from '../types';

function round(value: number): number {
  return Math.round(value * 10000) / 10000;
}

/** A human-readable representation of the island, including metadata. */
export function islandToJSON(island: Island): string {
  const payload = {
    seed: island.seed,
    numericSeed: island.numericSeed,
    size: island.size,
    seaLevel: island.seaLevel,
    elevationRange: { min: island.min, max: island.max },
    encoding: 'row-major float32, values in [0, 1]',
    biomes: BIOMES,
    heights: Array.from(island.heights, round),
    moisture: Array.from(island.moisture, round),
    biomesIndex: Array.from(island.biomes),
    rivers: Array.from(island.rivers),
  };
  return JSON.stringify(payload);
}

/** Raw little-endian Float32 heightmap, suitable for import into other tools. */
export function islandToRaw(island: Island): Blob {
  const copy = new Float32Array(island.heights);
  return new Blob([copy.buffer as ArrayBuffer], { type: 'application/octet-stream' });
}

/** Trigger a browser download for a blob. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
