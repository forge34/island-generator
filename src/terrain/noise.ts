/**
 * Seeded randomness and 2D noise helpers.
 *
 * Everything here is deterministic for a given seed, which is what makes an
 * island reproducible from its seed string alone.
 */

import type { Seed } from '../types';

/** Turn a string (or number) into a 32-bit unsigned seed using FNV-1a. */
export function hashSeed(input: Seed): number {
  const text = String(input);
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Small, fast, seeded PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next(): number {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Quintic smoothstep — keeps lattice noise continuous and free of creases. */
function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Deterministic hash of an integer lattice point to a float in [0, 1). */
function hashLattice(ix: number, iy: number, seed: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** 2D value noise in [0, 1). Cheap and good enough for terrain. */
export function valueNoise2D(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const ux = fade(x - x0);
  const uy = fade(y - y0);

  const n00 = hashLattice(x0, y0, seed);
  const n10 = hashLattice(x0 + 1, y0, seed);
  const n01 = hashLattice(x0, y0 + 1, seed);
  const n11 = hashLattice(x0 + 1, y0 + 1, seed);

  return lerp(lerp(n00, n10, ux), lerp(n01, n11, ux), uy);
}

export interface FbmOptions {
  octaves?: number;
  lacunarity?: number;
  gain?: number;
}

/**
 * Fractal Brownian motion: layered value noise in [0, 1).
 *
 * Each octave doubles the frequency and scales the amplitude by `gain`,
 * giving large rolling shapes plus finer detail.
 */
export function fbm2D(x: number, y: number, seed: number, options: FbmOptions = {}): number {
  const { octaves = 5, lacunarity = 2, gain = 0.5 } = options;

  let amplitude = 1;
  let frequency = 1;
  let sum = 0;
  let norm = 0;

  for (let octave = 0; octave < octaves; octave++) {
    sum += amplitude * valueNoise2D(x * frequency, y * frequency, seed + octave * 1013);
    norm += amplitude;
    amplitude *= gain;
    frequency *= lacunarity;
  }

  return sum / norm;
}

/**
 * Ridged fractal noise in [0, 1].
 *
 * Folding each octave around its midpoint turns the smooth hills of `fbm2D`
 * into sharp crests, which read as mountain ranges when masked by low-frequency
 * noise. Squaring the fold makes the ridges narrower and more pronounced.
 */
export function ridgedFbm2D(x: number, y: number, seed: number, options: FbmOptions = {}): number {
  const { octaves = 5, lacunarity = 2, gain = 0.5 } = options;

  let amplitude = 1;
  let frequency = 1;
  let sum = 0;
  let norm = 0;

  for (let octave = 0; octave < octaves; octave++) {
    const n = valueNoise2D(x * frequency, y * frequency, seed + octave * 1013);
    const ridge = 1 - Math.abs(n * 2 - 1);
    sum += amplitude * ridge * ridge;
    norm += amplitude;
    amplitude *= gain;
    frequency *= lacunarity;
  }

  return sum / norm;
}

/** Smooth Hermite ramp from `edge0` to `edge1`, clamped to [0, 1]. */
export function smoothstep(edge0: number, edge1: number, value: number): number {
  if (edge1 === edge0) return value < edge0 ? 0 : 1;
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const SEED_SYLLABLES = [
  'ar', 'bo', 'ca', 'dor', 'el', 'fen', 'gor', 'ha', 'is', 'jun',
  'kel', 'lo', 'mar', 'nu', 'or', 'pel', 'qua', 'ran', 'sol', 'tor',
  'ul', 'ver', 'wyn', 'xan', 'yor', 'zen',
];

/** A short, readable, pronounceable seed such as "marlofen". */
export function randomSeedString(): string {
  const pick = (): string =>
    SEED_SYLLABLES[Math.floor(Math.random() * SEED_SYLLABLES.length)] as string;
  return `${pick()}${pick()}${pick()}`;
}
