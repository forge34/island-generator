import { colorForHeight } from '../terrain/palette';
import type { Island, RenderOptions, Renderer } from '../types';

/**
 * Canvas 2D renderer.
 *
 * Takes a heightmap from the terrain module and paints it into a canvas as a
 * top-down map. Terrain generation knows nothing about this file, so a future
 * 3D renderer can consume the same heightmap without touching the generator.
 */

// Direction the "sun" comes from, normalised once.
const LIGHT = normalize3(-0.55, -0.7, 0.65);

function normalize3(x: number, y: number, z: number): [number, number, number] {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

function clampByte(value: number): number {
  if (value < 0) return 0;
  if (value > 255) return 255;
  return value | 0;
}

/**
 * Render an island heightmap into a canvas.
 */
export function renderHeightmap(
  canvas: HTMLCanvasElement,
  island: Island,
  { shading = true }: RenderOptions = {},
): HTMLCanvasElement {
  const { size, heights, seaLevel } = island;

  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is not available');

  const image = ctx.createImageData(size, size);
  const data = image.data;

  // Keep the apparent relief consistent across resolutions: bigger maps have
  // smaller per-pixel gradients, so exaggerate them proportionally.
  const exaggeration = 6 * (size / 512);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = y * size + x;
      const height = heights[index] as number;
      const [r, g, b] = colorForHeight(height, seaLevel);

      let shade = 1;
      if (shading && height >= seaLevel) {
        const left = heights[y * size + Math.max(0, x - 1)] as number;
        const right = heights[y * size + Math.min(size - 1, x + 1)] as number;
        const up = heights[Math.max(0, y - 1) * size + x] as number;
        const down = heights[Math.min(size - 1, y + 1) * size + x] as number;

        // Surface normal from central differences.
        const nx = (left - right) * exaggeration;
        const ny = (up - down) * exaggeration;
        const len = Math.hypot(nx, ny, 1) || 1;
        const diffuse = (nx * LIGHT[0] + ny * LIGHT[1] + LIGHT[2]) / len;
        shade = 0.72 + Math.max(0, diffuse) * 0.6;
      }

      const p = index * 4;
      data[p] = clampByte(r * shade);
      data[p + 1] = clampByte(g * shade);
      data[p + 2] = clampByte(b * shade);
      data[p + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** Renderer implementation, ready to swap in alongside a future 3D one. */
export const canvas2dRenderer: Renderer = {
  render(canvas, island, options) {
    renderHeightmap(canvas, island, options);
  },
};
