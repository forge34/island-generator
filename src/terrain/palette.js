/**
 * Elevation → colour mapping.
 *
 * Water and land each have their own ramp so the palette still reads well when
 * the sea level slider moves: water is always scaled to the space below sea
 * level, land to the space above it.
 */

const WATER_STOPS = [
  { t: 0.0, c: [8, 24, 58] }, // deep ocean
  { t: 0.55, c: [18, 62, 120] }, // ocean
  { t: 0.85, c: [42, 118, 160] }, // shallow
  { t: 1.0, c: [96, 176, 192] }, // shoreline water
];

const LAND_STOPS = [
  { t: 0.0, c: [224, 208, 152] }, // beach
  { t: 0.1, c: [146, 184, 104] }, // low grass
  { t: 0.32, c: [82, 138, 82] }, // grass
  { t: 0.55, c: [64, 112, 72] }, // forest
  { t: 0.72, c: [112, 116, 100] }, // rock
  { t: 0.86, c: [150, 144, 138] }, // high rock
  { t: 0.95, c: [216, 216, 218] }, // snow
  { t: 1.0, c: [250, 250, 252] }, // peak
];

function mix(a, b, t) {
  return a + (b - a) * t;
}

function sampleStops(stops, t) {
  const value = t <= 0 ? 0 : t >= 1 ? 1 : t;
  for (let i = 1; i < stops.length; i++) {
    const prev = stops[i - 1];
    const next = stops[i];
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
  return stops[stops.length - 1].c.slice();
}

/**
 * Colour for an elevation in [0, 1], relative to the current sea level.
 *
 * @param {number} height Normalised elevation.
 * @param {number} seaLevel Water cutoff in [0, 1].
 * @returns {[number, number, number]} RGB triplet, 0–255.
 */
export function colorForHeight(height, seaLevel) {
  const level = seaLevel > 0 && seaLevel < 1 ? seaLevel : 0.5;
  if (height < level) {
    return sampleStops(WATER_STOPS, height / level);
  }
  return sampleStops(LAND_STOPS, (height - level) / (1 - level));
}
