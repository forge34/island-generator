export type Seed = string | number;

/** Square map resolutions the UI offers. */
export type IslandSize = 256 | 512 | 1024;

/** Which renderer the app is showing. */
export type ViewMode = '2d' | '3d';

/** How the 3D camera is controlled. */
export type CameraMode = 'orbit' | 'walk';

export const DEFAULT_CAMERA_MODE: CameraMode = 'orbit';

/** Rendering budget for the 3D scene. */
export type Quality = 'low' | 'medium' | 'high';

export interface QualitySettings {
  segments: number;
  trees: number;
  rocks: number;
  shadowMapSize: number;
  dpr: [number, number];
  postFx: boolean;
  ssao: boolean;
}

export const QUALITY_LEVELS: readonly Quality[] = ['low', 'medium', 'high'];

export const DEFAULT_QUALITY: Quality = 'medium';

export const QUALITY_SETTINGS: Record<Quality, QualitySettings> = {
  low: {
    segments: 192,
    trees: 350,
    rocks: 150,
    shadowMapSize: 0,
    dpr: [1, 1],
    postFx: false,
    ssao: false,
  },
  medium: {
    segments: 320,
    trees: 1000,
    rocks: 400,
    shadowMapSize: 2048,
    dpr: [1, 1.5],
    postFx: true,
    ssao: false,
  },
  high: {
    segments: 512,
    trees: 2200,
    rocks: 800,
    shadowMapSize: 4096,
    dpr: [1, 2],
    postFx: true,
    ssao: true,
  },
};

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
