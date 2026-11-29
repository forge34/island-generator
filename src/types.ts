export type Seed = string | number;

/** Square map resolutions the UI offers. */
export type IslandSize = 256 | 512 | 1024;

/** Which renderer the app is showing. */
export type ViewMode = '2d' | '3d';

export interface IslandParams {
  seed: Seed;
  size: IslandSize;
  seaLevel: number;
  octaves?: number;
}

export interface Island {
  seed: Seed;
  numericSeed: number;
  size: number;
  seaLevel: number;
  heights: Float32Array;
  min: number;
  max: number;
}

export type RGB = [number, number, number];

export interface RenderOptions {
  shading?: boolean;
}

/** The seam for a future Three.js renderer. */
export interface Renderer {
  render(canvas: HTMLCanvasElement, island: Island, options?: RenderOptions): void;
}

export const ISLAND_SIZES: readonly IslandSize[] = [256, 512, 1024];

export const DEFAULT_SEED = 'archipelago';

export const SEA_LEVEL_MIN = 0.2;
export const SEA_LEVEL_MAX = 0.8;

export const DEFAULT_PARAMS: IslandParams = {
  seed: DEFAULT_SEED,
  size: 512,
  seaLevel: 0.45,
};
