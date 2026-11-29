import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ScatterItem } from '../../renderers/three/scatter';

interface InstancedPropsProps {
  items: ScatterItem[];
  geometry: THREE.BufferGeometry;
}

/** Draw a set of scattered props as one instanced mesh. */
export function InstancedProps({ items, geometry }: InstancedPropsProps) {
  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;

    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const color = new THREE.Color();

    for (let i = 0; i < items.length; i++) {
      const item = items[i] as ScatterItem;
      position.set(item.x, item.y, item.z);
      quaternion.setFromAxisAngle(up, item.rotation);
      scale.setScalar(item.scale);
      matrix.compose(position, quaternion, scale);
      mesh.setMatrixAt(i, matrix);
      color.setRGB(item.tint[0], item.tint[1], item.tint[2]);
      mesh.setColorAt(i, color);
    }

    mesh.count = items.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items, geometry]);

  if (items.length === 0) return null;

  return (
    <instancedMesh ref={ref} args={[geometry, undefined, items.length]} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.9} metalness={0} />
    </instancedMesh>
  );
}
