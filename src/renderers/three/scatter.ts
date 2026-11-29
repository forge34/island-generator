import { hashSeed, mulberry32 } from '../../terrain/noise';
import { walkabilityAtWorld } from '../../terrain/walkability';
import type { Island } from '../../types';
import { classifyBiome, sampleMoisture, sampleSlope } from './biomes';
import { HEIGHT_SCALE, WORLD_SIZE } from './constants';
import { sampleHeight } from './terrain';

/**
 * Deterministic prop placement.
 *
 * A jittered grid keeps trees from clumping too tightly, while rejection by
 * biome/slope keeps forests on gentle, moist ground and rocks on cliffs and
 * shores. All randomness comes from the island seed, so a shared link
 * reproduces the same vegetation.
 */

export type PropKind = 'conifer' | 'broadleaf' | 'rock';

export interface ScatterItem {
  x: number;
  y: number;
  z: number;
  rotation: number;
  scale: number;
  tint: [number, number, number];
  kind: PropKind;
}

export interface ScatterOptions {
  trees?: number;
  rocks?: number;
  worldSize?: number;
}

export interface ScatterResult {
  trees: ScatterItem[];
  rocks: ScatterItem[];
}

function* jitteredCandidates(count: number, worldSize: number, random: () => number) {
  const cells = Math.max(2, Math.ceil(Math.sqrt(count * 4)));
  const cellSize = worldSize / cells;
  const half = worldSize / 2;

  for (let row = 0; row < cells; row++) {
    for (let column = 0; column < cells; column++) {
      const x = -half + (column + 0.15 + random() * 0.7) * cellSize;
      const z = -half + (row + 0.15 + random() * 0.7) * cellSize;
      yield { x, z };
    }
  }
}

export function generateScatter(island: Island, options: ScatterOptions = {}): ScatterResult {
  const { trees = 1000, rocks = 400, worldSize = WORLD_SIZE } = options;
  const random = mulberry32((hashSeed(island.seed) ^ 0xa5a5a5a5) >>> 0);

  const treeItems: ScatterItem[] = [];
  for (const { x, z } of jitteredCandidates(trees, worldSize, random)) {
    if (treeItems.length >= trees) break;

    const biome = classifyBiome(island, x, z, worldSize);
    if (biome !== 'forest' && biome !== 'grass') continue;
    if (sampleSlope(island, x, z, worldSize) > 0.04) continue;

    const moisture = sampleMoisture(island, x, z);
    // Keep walkable clearings open so they can actually be explored on foot.
    const clearing = walkabilityAtWorld(x, z, worldSize, island.numericSeed);
    const chance = (biome === 'forest' ? 0.92 : 0.3) * (1 - clearing * 0.85);
    if (random() > chance) continue;

    const kind: PropKind = moisture > 0.54 ? 'conifer' : 'broadleaf';
    treeItems.push({
      x,
      y: sampleHeight(island, x, z, worldSize) * HEIGHT_SCALE,
      z,
      rotation: random() * Math.PI * 2,
      scale: 0.72 + random() * 0.75,
      tint: [0.85 + random() * 0.3, 0.88 + random() * 0.25, 0.8 + random() * 0.3],
      kind,
    });
  }

  const rockItems: ScatterItem[] = [];
  for (const { x, z } of jitteredCandidates(rocks, worldSize, random)) {
    if (rockItems.length >= rocks) break;

    const biome = classifyBiome(island, x, z, worldSize);
    if (biome === 'ocean') continue;

    const slope = sampleSlope(island, x, z, worldSize);
    const clearing = walkabilityAtWorld(x, z, worldSize, island.numericSeed);
    const chance =
      (biome === 'rock' || slope > 0.035
        ? 0.7
        : biome === 'beach'
          ? 0.3
          : biome === 'snow'
            ? 0.25
            : 0.1) * (1 - clearing * 0.7);
    if (random() > chance) continue;

    rockItems.push({
      x,
      y: sampleHeight(island, x, z, worldSize) * HEIGHT_SCALE,
      z,
      rotation: random() * Math.PI * 2,
      scale: 0.4 + random() * 1.1,
      tint: [0.85 + random() * 0.25, 0.85 + random() * 0.25, 0.88 + random() * 0.22],
      kind: 'rock',
    });
  }

  return { trees: treeItems, rocks: rockItems };
}
