import { useEffect, useMemo } from 'react';
import { buildTerrainGeometry } from '../../renderers/three/terrain';
import type { Island } from '../../types';

/**
 * Smooth-shaded terrain mesh. Geometry is rebuilt when the island changes and
 * disposed when it is replaced or the component unmounts.
 */
export function TerrainMesh({ island }: { island: Island }) {
  const geometry = useMemo(() => buildTerrainGeometry(island), [island]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.95} metalness={0} />
    </mesh>
  );
}
