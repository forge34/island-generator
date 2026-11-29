import { HEIGHT_SCALE, WATER_OPACITY, WORLD_SIZE } from '../../renderers/three/constants';

/**
 * Translucent water plane at the current sea level. The seabed colours on the
 * terrain show through, so depth reads without any shader work.
 */
export function WaterPlane({ seaLevel }: { seaLevel: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, seaLevel * HEIGHT_SCALE, 0]}>
      <planeGeometry args={[WORLD_SIZE * 1.6, WORLD_SIZE * 1.6]} />
      <meshStandardMaterial
        color="#2f6f95"
        transparent
        opacity={WATER_OPACITY}
        roughness={0.25}
        metalness={0.15}
      />
    </mesh>
  );
}
