import * as THREE from 'three';
import { colorForHeight, seabedColor } from '../../terrain/palette';
import type { Island, RGB } from '../../types';
import { DEFAULT_SEGMENTS, HEIGHT_SCALE, MAX_SEGMENTS, WORLD_SIZE } from './constants';

/**
 * Heightmap → smooth-shaded terrain geometry.
 *
 * Pure and framework-free: it returns a BufferGeometry with displaced
 * vertices and per-vertex colours. Nothing here imports React or three's
 * renderer, so it can be reused or tested independently.
 */

export interface TerrainGeometryOptions {
  segments?: number;
  heightScale?: number;
  worldSize?: number;
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Bilinear height sample in [0, 1] for world coordinates (x, z). */
export function sampleHeight(
  island: Island,
  worldX: number,
  worldZ: number,
  worldSize = WORLD_SIZE,
): number {
  const { size, heights } = island;
  const maxIndex = size - 1;
  const u = clamp((worldX / worldSize + 0.5) * maxIndex, 0, maxIndex);
  const v = clamp((worldZ / worldSize + 0.5) * maxIndex, 0, maxIndex);

  const x0 = Math.floor(u);
  const y0 = Math.floor(v);
  const x1 = Math.min(x0 + 1, maxIndex);
  const y1 = Math.min(y0 + 1, maxIndex);
  const fx = u - x0;
  const fy = v - y0;

  const top = lerp(heights[y0 * size + x0] as number, heights[y0 * size + x1] as number, fx);
  const bottom = lerp(heights[y1 * size + x0] as number, heights[y1 * size + x1] as number, fx);
  return lerp(top, bottom, fy);
}

/** Land above the waterline, seabed below it. */
export function terrainColor(height: number, seaLevel: number): RGB {
  return height >= seaLevel ? colorForHeight(height, seaLevel) : seabedColor(height, seaLevel);
}

/**
 * Build a smooth-shaded terrain mesh from an island heightmap.
 *
 * The grid is capped at MAX_SEGMENTS so a 1024² map doesn't produce millions
 * of triangles; a stride samples the heightmap down to the mesh resolution.
 */
export function buildTerrainGeometry(
  island: Island,
  options: TerrainGeometryOptions = {},
): THREE.BufferGeometry {
  const {
    segments = Math.min(DEFAULT_SEGMENTS, island.size - 1),
    heightScale = HEIGHT_SCALE,
    worldSize = WORLD_SIZE,
  } = options;

  const gridSegments = Math.max(1, Math.min(segments, MAX_SEGMENTS, island.size - 1));

  const geometry = new THREE.PlaneGeometry(worldSize, worldSize, gridSegments, gridSegments);
  geometry.rotateX(-Math.PI / 2);

  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  const count = position.count;
  const colors = new Float32Array(count * 3);

  // Palette colours are sRGB; three expects vertex colours in linear space.
  const scratch = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const height = sampleHeight(island, x, z, worldSize);
    position.setY(i, height * heightScale);

    const [r, g, b] = terrainColor(height, island.seaLevel);
    scratch.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);

    const offset = i * 3;
    colors[offset] = scratch.r;
    colors[offset + 1] = scratch.g;
    colors[offset + 2] = scratch.b;
  }

  position.needsUpdate = true;
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}
