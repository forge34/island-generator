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
- **2D and 3D views** — a shaded top-down map and a smooth-shaded, low-poly 3D
  island with a seabed, water plane, procedural sky and hillside lighting.
- **Camera controls** — orbit, zoom and WASD panning in 3D.
- **Live controls** — seed, map size (256/512/1024), and sea level.
- **Shareable links** — seed, size, sea level and view mode are encoded in the
  URL hash.
- **PNG export** — download the 2D map at full resolution.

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
- *Download PNG* exports the current map.

**3D island**

- **Drag** to orbit, **scroll** to zoom.
- **WASD** / arrow keys to pan, **Shift** to sprint.
- Keyboard panning is ignored while typing in the seed field.

## How it works

1. `src/terrain/noise.ts` — seeded hashing, a mulberry32 PRNG, 2D value noise,
   and fractal Brownian motion (fBm).
2. `src/terrain/island.ts` — samples fBm over the map, warps the coordinates for
   a ragged coastline, multiplies by a radial falloff to form an island, and
   normalises the result to `[0, 1]`.
3. `src/terrain/palette.ts` — maps elevation to colour with separate water, land
   and seabed ramps relative to the current sea level.
4. `src/renderers/canvas2d.ts` — paints the heightmap into an `ImageData` buffer
   with simple hillshading.
5. `src/renderers/three/terrain.ts` — converts the same heightmap into a
   smooth-shaded `BufferGeometry`, sampling height bilinearly and baking
   per-vertex colours (converted sRGB → linear).

Terrain generation is decoupled from rendering and from React. `generateIsland()`
returns a plain `{ seed, size, seaLevel, heights }` object and knows nothing
about the canvas or the scene, so both renderers consume the same data.

The React layer only owns the shell. `useIsland` memoises the heightmap on
seed/size (sea-level changes just recolour), `IslandCanvas` paints into a canvas
ref inside an effect, and the Three.js view is lazy-loaded so it never ships in
the 2D bundle.

## Project layout

```
src/
├── main.tsx                  # React entry point
├── App.tsx                   # state, URL hash sync, view switching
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
│   ├── noise.ts              # seeded PRNG + noise + fBm
│   ├── island.ts             # heightmap generation
│   └── palette.ts            # elevation → colour
├── renderers/
│   ├── canvas2d.ts           # heightmap → canvas
│   └── three/
│       ├── constants.ts      # world scale and camera settings
│       └── terrain.ts        # heightmap → BufferGeometry
├── types.ts                  # shared types and defaults
├── style.css
└── vite-env.d.ts
```

## Roadmap

- [x] Three.js renderer (3D terrain view)
- [x] Orbit + WASD camera controls
- [ ] Shadows and post-processing (SSAO, bloom, tone mapping)
- [ ] Reflective water with shoreline foam
- [ ] Instanced vegetation and rocks
- [ ] Terrain LOD and erosion
- [ ] Better noise: ridged mountain ranges, rivers, biomes
- [ ] Export heightmap data (JSON / raw)
