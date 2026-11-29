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
/** Walk mode lowers the eye close to the ground, so nearly clipping helps. */
export const CAMERA_NEAR = 0.1;
export const CAMERA_FAR = 900;

/** Natural field of view while walking, versus the orbit view's long lens. */
export const WALK_FOV = 68;

/** Single low, warm sun direction shared by the sky, sun, IBL and water. */
export const SUN_DIRECTION: readonly [number, number, number] = [-0.62, 0.3, -0.72];

/** Aerial perspective. The near end of the island stays crisp while the far
 * shore and peaks fade into the horizon colour. Shared by the scene fog and
 * the hand-written water shader so land and water fade identically. */
export const FOG_COLOR = '#e3bd95';
export const FOG_NEAR = 55;
export const FOG_FAR = 230;

/** Water extends far enough that its edge sits below the visual horizon. */
export const WATER_PLANE_SIZE = WORLD_SIZE * 20;

export const WATER_OPACITY = 0.72;

/** Default prop budgets until quality presets are applied. */
export const DEFAULT_TREE_COUNT = 1000;
export const DEFAULT_ROCK_COUNT = 400;
