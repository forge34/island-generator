import { fbm2D } from './noise';

/**
 * Seeded walkability field.
 *
 * A low-frequency noise field marks broad, gentle regions of the map that make
 * good plains and corridors. It depends only on the island seed and normalised
 * position, so the same seed always produces the same walkable spaces and sea
 * level changes never move them.
 */

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Walkability in [0, 1] at a normalised map position (-0.5 .. 0.5). */
export function walkabilityAt(nx: number, ny: number, numericSeed: number): number {
  const broad = fbm2D(nx * 3.2 + 13.7, ny * 3.2 - 8.4, numericSeed ^ 0x2f1b3c9d, {
    octaves: 3,
  });
  const bands = fbm2D(nx * 1.8 - 21.3, ny * 1.8 + 5.6, numericSeed ^ 0x6ed9e4a1, {
    octaves: 2,
  });
  return smoothstep(0.52, 0.66, broad * 0.65 + bands * 0.35);
}

/** Walkability at a world-space position on a map of `worldSize` units. */
export function walkabilityAtWorld(
  worldX: number,
  worldZ: number,
  worldSize: number,
  numericSeed: number,
): number {
  return walkabilityAt(worldX / worldSize, worldZ / worldSize, numericSeed);
}
