/**
 * Lightweight hydraulic droplet erosion.
 *
 * Each droplet follows the local gradient, picking up sediment when it moves
 * downhill and dropping it when it slows down or starts climbing. The PRNG is
 * seeded from the island seed so the result stays reproducible.
 */

import { mulberry32 } from './noise';

const INERTIA = 0.3;
const CAPACITY_FACTOR = 4;
const MIN_CAPACITY = 0.001;
const ERODE_SPEED = 0.3;
const DEPOSIT_SPEED = 0.3;
const EVAPORATE = 0.02;
const GRAVITY = 4;
const MAX_LIFETIME = 48;

interface Sample {
  height: number;
  gx: number;
  gy: number;
}

function sample(heights: Float32Array, size: number, x: number, y: number): Sample {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(x0 + 1, size - 1);
  const y1 = Math.min(y0 + 1, size - 1);
  const fx = x - x0;
  const fy = y - y0;

  const h00 = heights[y0 * size + x0] as number;
  const h10 = heights[y0 * size + x1] as number;
  const h01 = heights[y1 * size + x0] as number;
  const h11 = heights[y1 * size + x1] as number;

  return {
    height:
      h00 * (1 - fx) * (1 - fy) +
      h10 * fx * (1 - fy) +
      h01 * (1 - fx) * fy +
      h11 * fx * fy,
    gx: (h10 - h00) * (1 - fy) + (h11 - h01) * fy,
    gy: (h01 - h00) * (1 - fx) + (h11 - h10) * fx,
  };
}

/** Add (or, with a negative amount, remove) sediment around a floating point position. */
function addSediment(
  heights: Float32Array,
  size: number,
  x: number,
  y: number,
  amount: number,
): void {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(x0 + 1, size - 1);
  const y1 = Math.min(y0 + 1, size - 1);
  const fx = x - x0;
  const fy = y - y0;

  const weights: [number, number][] = [
    [y0 * size + x0, (1 - fx) * (1 - fy)],
    [y0 * size + x1, fx * (1 - fy)],
    [y1 * size + x0, (1 - fx) * fy],
    [y1 * size + x1, fx * fy],
  ];

  for (const [index, weight] of weights) {
    const next = (heights[index] as number) + amount * weight;
    heights[index] = next < 0 ? 0 : next;
  }
}

/**
 * Erode a normalised heightmap in place.
 *
 * @param droplets Higher values give smoother, more weathered terrain.
 */
export function erodeHeightmap(
  heights: Float32Array,
  size: number,
  seed: number,
  droplets = Math.min(20000, size * 12),
): void {
  const random = mulberry32(seed ^ 0x9e3779b9);

  for (let d = 0; d < droplets; d++) {
    let posX = random() * (size - 1);
    let posY = random() * (size - 1);
    let dirX = 0;
    let dirY = 0;
    let speed = 1;
    let water = 1;
    let sediment = 0;

    for (let life = 0; life < MAX_LIFETIME; life++) {
      const here = sample(heights, size, posX, posY);

      dirX = dirX * INERTIA - here.gx * (1 - INERTIA);
      dirY = dirY * INERTIA - here.gy * (1 - INERTIA);
      const dirLength = Math.hypot(dirX, dirY);
      if (dirLength < 1e-6) break;
      dirX /= dirLength;
      dirY /= dirLength;

      const nextX = posX + dirX;
      const nextY = posY + dirY;
      if (nextX < 0 || nextY < 0 || nextX >= size - 1 || nextY >= size - 1) break;

      const delta = sample(heights, size, nextX, nextY).height - here.height;
      const capacity = Math.max(-delta * speed * water * CAPACITY_FACTOR, MIN_CAPACITY);

      if (sediment > capacity || delta > 0) {
        const amount =
          delta > 0
            ? Math.min(delta, sediment)
            : (sediment - capacity) * DEPOSIT_SPEED;
        addSediment(heights, size, posX, posY, amount);
        sediment -= amount;
      } else {
        const amount = Math.min((capacity - sediment) * ERODE_SPEED, -delta);
        addSediment(heights, size, posX, posY, -amount);
        sediment += amount;
      }

      speed = Math.sqrt(Math.max(0, speed * speed - delta * GRAVITY));
      water *= 1 - EVAPORATE;
      posX = nextX;
      posY = nextY;
      if (speed < 0.01 || water < 0.01) break;
    }
  }
}
