import * as THREE from 'three';
import { mulberry32 } from '../../terrain/noise';

/**
 * Tileable ripple normal map generated at runtime — no texture download.
 * A small wrapped noise lattice is bilinearly sampled and converted to a
 * tangent-space normal map.
 */
export function createRippleTexture(): THREE.CanvasTexture {
  const size = 256;
  const period = 32;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context is not available');

  const image = context.createImageData(size, size);
  const random = mulberry32(0x5eed1234);
  const lattice = new Float32Array(period * period);
  for (let i = 0; i < lattice.length; i++) {
    lattice[i] = random();
  }

  const wrap = (value: number) => ((value % period) + period) % period;

  const sample = (x: number, y: number): number => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);

    const ix0 = wrap(xi);
    const iy0 = wrap(yi);
    const ix1 = wrap(xi + 1);
    const iy1 = wrap(yi + 1);

    const h00 = lattice[iy0 * period + ix0] as number;
    const h10 = lattice[iy0 * period + ix1] as number;
    const h01 = lattice[iy1 * period + ix0] as number;
    const h11 = lattice[iy1 * period + ix1] as number;

    const top = h00 + (h10 - h00) * sx;
    const bottom = h01 + (h11 - h01) * sx;
    return top + (bottom - top) * sy;
  };

  const heightAt = (x: number, y: number) =>
    sample((x / size) * period, (y / size) * period);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = heightAt((x + 1) % size, y) - heightAt((x - 1 + size) % size, y);
      const dy = heightAt(x, (y + 1) % size) - heightAt(x, (y - 1 + size) % size);

      const nx = -dx * 2.0;
      const ny = -dy * 2.0;
      const length = Math.hypot(nx, ny, 1);

      const offset = (y * size + x) * 4;
      image.data[offset] = Math.round(((nx / length) * 0.5 + 0.5) * 255);
      image.data[offset + 1] = Math.round(((ny / length) * 0.5 + 0.5) * 255);
      image.data[offset + 2] = Math.round(((1 / length) * 0.5 + 0.5) * 255);
      image.data[offset + 3] = 255;
    }
  }

  context.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
