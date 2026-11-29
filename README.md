# Island Generator

A procedural island generator built with TypeScript, React, Canvas 2D and
Three.js. Type a seed, get the same island every time — as a top-down map or a
3D island you can orbit around.

![Island Generator 2D](docs/preview.png)

![Island Generator 3D](docs/preview-3d.png)

## Features

- **Seeded, reproducible islands** — the same seed always produces the same map.
- **Organic coastlines** — fractal noise combined with a domain-warped radial
  falloff, so islands are centred but never circular.
- **Mountain ranges** — ridged fBm revealed by a low-frequency mask.
- **Erosion and rivers** — seeded hydraulic droplets weather the terrain, then
  water particles carve channels down to the sea.
- **Biomes** — beach, grass, forest, desert, rock and snow from elevation,
  slope and a seeded moisture field.
- **2D and 3D views** — a shaded top-down map and a smooth-shaded, low-poly 3D
  island with a seabed, water plane, procedural sky and hillside lighting.
- **Camera controls** — orbit, zoom and WASD panning in 3D.
- **Live controls** — seed, map size (256/512/1024), sea level and hillshading.
- **Shareable links** — seed, size, sea level and view mode are encoded in the
  URL hash.
- **Exports** — PNG (2D), raw Float32 heightmap, and JSON with metadata,
  moisture, biomes and rivers.

## Tech stack

- [Vite](https://vite.dev/) for the dev server and build
- TypeScript in strict mode
- React 19 for the UI shell
- Canvas 2D for the map renderer
- Three.js with [React Three Fiber](https://r3f.docs.pmnd.rs/) and
  [drei](https://drei.docs.pmnd.rs/) for the 3D view
- pnpm for package management

## Getting started

```bash
pnpm install
pnpm dev
```

Open the printed local URL in your browser.

## Scripts

| Script | Description |
| --- | --- |
| `pnpm dev` | Start the Vite dev server |
| `pnpm typecheck` | Type-check the project with `tsc` |
| `pnpm build` | Type-check, then build into `dist/` |
| `pnpm preview` | Preview the production build locally |

## Controls

**2D map**

- Seed field, size selector, and sea-level slider update live.
- *Generate* applies a typed seed immediately (otherwise it debounces).
- *Hillshading* toggles the slope-based lighting.
- *Download PNG* exports the current map at full resolution.

**3D island**

- **Drag** to orbit, **scroll** to zoom.
- **WASD** / arrow keys to pan, **Shift** to sprint.
- Keyboard panning is ignored while typing in the seed field.

**Any view**

- *Export JSON* downloads metadata, heights, moisture, biomes and rivers.
- *Export RAW* downloads the raw Float32 heightmap for other tools.

## How it works

1. `src/terrain/noise.ts` — seeded hashing, a mulberry32 PRNG, 2D value noise,
   fBm, ridged fBm and smoothstep helpers.
2. `src/terrain/island.ts` — samples noise over the map, warps the coordinates
   for a ragged coastline, adds masked mountain ranges, multiplies by a radial
   falloff, erodes the result, carves rivers, classifies biomes and normalises
   the heights to `[0, 1]`.
3. `src/terrain/erosion.ts`, `rivers.ts` and `biomes.ts` — the deterministic
   terrain detail passes, all driven by the island seed.
4. `src/terrain/palette.ts` — maps elevation and biome to colour with separate
   water, land and seabed ramps relative to the current sea level.
5. `src/renderers/canvas2d.ts` — paints the heightmap into an `ImageData` buffer
   with optional hillshading and river tinting.
6. `src/renderers/three/terrain.ts` — converts the same heightmap into a
   smooth-shaded `BufferGeometry`, sampling height bilinearly and baking
   per-vertex colours (converted sRGB → linear).

Terrain generation is decoupled from rendering and from React. `generateIsland()`
returns a plain typed object and knows nothing about the canvas or the scene,
so both renderers consume the same data.

The React layer only owns the shell. `useIsland` memoises the heightmap on
seed/size (sea-level changes just recolour), `IslandCanvas` paints into a canvas
ref inside an effect, and the Three.js view is lazy-loaded so it never ships in
the 2D bundle.

## Project layout

```
src/
├── main.tsx                  # React entry point
├── App.tsx                   # state, URL hash sync, exports, view switching
├── components/
│   ├── ControlPanel.tsx      # seed/size/sea-level/actions
│   ├── IslandCanvas.tsx      # imperative 2D canvas rendering
│   ├── StatusBar.tsx
│   ├── ViewToggle.tsx        # 2D map / 3D island
│   └── three/
│       ├── Scene3D.tsx       # R3F canvas, sky, lights, water
│       ├── TerrainMesh.tsx   # heightmap → mesh
│       ├── WaterPlane.tsx
│       └── CameraRig.tsx     # WASD pan on top of OrbitControls
├── hooks/
│   ├── useIsland.ts          # params → memoised island
│   └── useHashState.ts       # read/write shareable URL state
├── terrain/
│   ├── noise.ts              # seeded PRNG + noise + fBm + ridged fBm
│   ├── island.ts             # heightmap generation pipeline
│   ├── erosion.ts            # hydraulic droplet erosion
│   ├── rivers.ts             # flow accumulation and channel carving
│   ├── biomes.ts             # elevation/slope/moisture → biome
│   └── palette.ts            # elevation + biome → colour
├── renderers/
│   ├── canvas2d.ts           # heightmap → canvas
│   └── three/
│       ├── constants.ts      # world scale and camera settings
│       └── terrain.ts        # heightmap → BufferGeometry
├── exporters/
│   └── heightmap.ts          # JSON / raw Float32 downloads
├── types.ts                  # shared types and defaults
├── style.css
└── vite-env.d.ts
```

## Roadmap

- [x] Three.js renderer (3D terrain view)
- [x] Orbit + WASD camera controls
- [x] Erosion, rivers and ridged mountain ranges
- [x] Biome and coastline detail
- [x] Export heightmap data (JSON / raw)
- [ ] Shadows and post-processing (SSAO, bloom, tone mapping)
- [ ] Reflective water with shoreline foam
- [ ] Instanced vegetation and rocks
- [ ] Terrain LOD
