/**
 * Elevation → colour mapping.
 *
 * Water and land each have their own ramp so the palette still reads well when
 * the sea level slider moves: water is always scaled to the space below sea
 * level, land to the space above it. Land colours are then nudged toward the
 * cell's biome tint, and river cells are blended toward water.
 */

import { BIOMES, type Biome, type Island, type RGB } from '../types';

interface Stop {
  t: number;
  c: RGB;
}

const WATER_STOPS: readonly Stop[] = [
  { t: 0.0, c: [8, 24, 58] }, // deep ocean
  { t: 0.55, c: [18, 62, 120] }, // ocean
  { t: 0.85, c: [42, 118, 160] }, // shallow
  { t: 1.0, c: [96, 176, 192] }, // shoreline water
];

const LAND_STOPS: readonly Stop[] = [
  { t: 0.0, c: [224, 208, 152] }, // beach
  { t: 0.1, c: [146, 184, 104] }, // low grass
  { t: 0.32, c: [82, 138, 82] }, // grass
  { t: 0.55, c: [64, 112, 72] }, // forest
  { t: 0.72, c: [112, 116, 100] }, // rock
  { t: 0.86, c: [150, 144, 138] }, // high rock
  { t: 0.95, c: [216, 216, 218] }, // snow
  { t: 1.0, c: [250, 250, 252] }, // peak
];

// Below the waterline the 3D view shows the seabed through translucent water,
// so deep areas read darker and shallows turn sandy.
const SEABED_STOPS: readonly Stop[] = [
  { t: 0.0, c: [26, 34, 44] }, // deep
  { t: 0.5, c: [58, 72, 66] }, // shelf
  { t: 0.85, c: [120, 120, 96] }, // shallows
  { t: 1.0, c: [198, 186, 142] }, // sand
];

const BIOME_TINT: Record<Biome, RGB> = {
  ocean: [8, 24, 58],
  beach: [232, 214, 164],
  grass: [130, 174, 104],
  forest: [58, 110, 74],
  desert: [214, 184, 124],
  rock: [128, 126, 120],
  snow: [236, 238, 242],
};

const RIVER_COLOR: RGB = [58, 140, 184];

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function mixRGB(a: RGB, b: RGB, t: number): RGB {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
}

function sampleStops(stops: readonly Stop[], t: number): RGB {
  const value = t <= 0 ? 0 : t >= 1 ? 1 : t;
  for (let i = 1; i < stops.length; i++) {
    const prev = stops[i - 1] as Stop;
    const next = stops[i] as Stop;
    if (value <= next.t) {
      const span = next.t - prev.t || 1;
      const k = (value - prev.t) / span;
      return [
        mix(prev.c[0], next.c[0], k),
        mix(prev.c[1], next.c[1], k),
        mix(prev.c[2], next.c[2], k),
      ];
    }
  }
  const last = stops[stops.length - 1] as Stop;
  return [last.c[0], last.c[1], last.c[2]];
}

/**
 * Colour for an elevation in [0, 1], relative to the current sea level.
 */
export function colorForHeight(
  height: number,
  seaLevel: number,
  biome?: Biome,
  river = false,
): RGB {
  const level = seaLevel > 0 && seaLevel < 1 ? seaLevel : 0.5;
  if (height < level) {
    return sampleStops(WATER_STOPS, height / level);
  }

  const land = sampleStops(LAND_STOPS, (height - level) / (1 - level));
  if (river) return mixRGB(land, RIVER_COLOR, 0.55);
  if (!biome) return land;
  return mixRGB(land, BIOME_TINT[biome], 0.45);
}

/** Colour for terrain below the waterline, seen through translucent water. */
export function seabedColor(height: number, seaLevel: number): RGB {
  const level = seaLevel > 0 ? seaLevel : 0.5;
  return sampleStops(SEABED_STOPS, height / level);
}

/** Colour for one cell of a generated island. */
export function colorAt(island: Island, index: number): RGB {
  const biome = BIOMES[island.biomes[index] as number] ?? 'grass';
  return colorForHeight(
    island.heights[index] as number,
    island.seaLevel,
    biome,
    island.rivers[index] === 1,
  );
}
