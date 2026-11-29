import * as THREE from 'three';
import type { Island } from '../../types';

/**
 * Pack the heightmap into an 8-bit single-channel texture so the water shader
 * can compute depth at any world position. UnsignedByte with linear filtering
 * works everywhere, unlike float textures.
 */
export function createHeightTexture(island: Island): THREE.DataTexture {
  const data = new Uint8Array(island.heights.length);
  for (let i = 0; i < island.heights.length; i++) {
    const height = island.heights[i] as number;
    data[i] = Math.max(0, Math.min(255, Math.round(height * 255)));
  }

  const texture = new THREE.DataTexture(
    data,
    island.size,
    island.size,
    THREE.RedFormat,
    THREE.UnsignedByteType,
  );
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}
