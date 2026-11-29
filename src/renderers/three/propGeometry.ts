import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Small, stylised prop geometries with baked vertex colours.
 *
 * These are merged into one geometry per prop type so forests and rocks can be
 * drawn with a single InstancedMesh each.
 */

type RGB = [number, number, number];

function withColor(geometry: THREE.BufferGeometry, color: RGB): THREE.BufferGeometry {
  const count = geometry.getAttribute('position').count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = color[0];
    colors[i * 3 + 1] = color[1];
    colors[i * 3 + 2] = color[2];
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

/** Ensure all parts share the same indexedness before merging. */
function part(geometry: THREE.BufferGeometry, color: RGB): THREE.BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (flat !== geometry) geometry.dispose();
  return withColor(flat, color);
}

export function createTreeGeometry(kind: 'conifer' | 'broadleaf'): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const trunk = new THREE.CylinderGeometry(0.13, 0.2, 1.3, 6);
  trunk.translate(0, 0.65, 0);
  parts.push(part(trunk, [0.32, 0.22, 0.14]));

  if (kind === 'conifer') {
    const lower = new THREE.ConeGeometry(0.85, 1.8, 7);
    lower.translate(0, 1.65, 0);
    parts.push(part(lower, [0.1, 0.3, 0.13]));

    const upper = new THREE.ConeGeometry(0.6, 1.5, 7);
    upper.translate(0, 2.6, 0);
    parts.push(part(upper, [0.13, 0.36, 0.16]));
  } else {
    const crown = new THREE.IcosahedronGeometry(0.85, 1);
    crown.translate(0, 2.05, 0);
    parts.push(part(crown, [0.2, 0.38, 0.15]));

    const crownTop = new THREE.IcosahedronGeometry(0.58, 0);
    crownTop.translate(0.35, 2.6, 0.12);
    parts.push(part(crownTop, [0.24, 0.44, 0.17]));
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((geometry) => geometry.dispose());
  if (!merged) throw new Error('Failed to merge tree geometry');

  merged.computeVertexNormals();
  merged.computeBoundingSphere();
  return merged;
}

export function createRockGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.DodecahedronGeometry(0.65, 0);
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < position.count; i++) {
    position.setY(i, position.getY(i) * 0.72);
  }
  position.needsUpdate = true;

  const rock = part(geometry, [0.4, 0.4, 0.39]);
  rock.computeVertexNormals();
  rock.computeBoundingSphere();
  return rock;
}
