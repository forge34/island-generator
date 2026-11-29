/** World-space scale for the 3D scene (units). */
export const WORLD_SIZE = 100;

/** Vertical scale applied to normalised heights. Kept low so peaks read as
 * landforms rather than toy spikes relative to the island's width. */
export const HEIGHT_SCALE = 16;

/** Default and maximum mesh resolution, independent of heightmap size. */
export const DEFAULT_SEGMENTS = 320;
export const MAX_SEGMENTS = 512;

/** A longer lens compresses perspective and makes the island feel vast. */
export const CAMERA_FOV = 40;
export const CAMERA_NEAR = 0.5;
export const CAMERA_FAR = 900;

/** Aerial perspective. The near end of the island stays crisp while the far
 * shore and peaks fade into the horizon colour. Shared by the scene fog and
 * the hand-written water shader so land and water fade identically. */
export const FOG_COLOR = '#d3e2ec';
export const FOG_NEAR = 40;
export const FOG_FAR = 180;

/** Water extends far enough that its edge sits below the visual horizon. */
export const WATER_PLANE_SIZE = WORLD_SIZE * 20;

export const WATER_OPACITY = 0.72;

/** Default prop budgets until quality presets are applied. */
export const DEFAULT_TREE_COUNT = 1000;
export const DEFAULT_ROCK_COUNT = 400;
