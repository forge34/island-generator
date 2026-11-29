# Island Generator

A procedural island generator built with TypeScript, React, Canvas 2D and
Three.js. Type a seed, get the same island every time — as a shaded top-down
map or as a populated 3D island you can explore.

## Screenshots

**2D map**

![Island Generator 2D](docs/preview.png)

**3D island**

![Island Generator 3D](docs/preview-3d.png)

**Fullscreen view**

![Island Generator fullscreen](docs/preview-fullscreen.png)

## Features

- **Seeded, reproducible islands** — the same seed always produces the same
  terrain, forest and rock layout.
- **Organic coastlines** — fractal noise combined with a domain-warped radial
  falloff, so islands are centred but never circular.
- **2D and 3D views** — a shaded heightmap and a smooth-shaded 3D scene with
  biome-based forests, rocks, a seabed and procedural water.
- **Realistic-ish lighting** — soft sun shadows, image-based lighting generated
  from the procedural sky, hemisphere fill and ACES tone mapping.
- **Procedural water** — depth-based shallow colours, shoreline foam, Fresnel
  sky reflection, sun glint, gentle swell and generated ripple normals.
- **Immersive full screen** — native Fullscreen API with a CSS fallback and a
  minimal HUD (`F` to toggle).
- **Live controls** — seed, map size (256/512/1024), sea level and three quality
  presets.
- **Shareable links** — seed, size, sea level, view and quality live in the URL
  hash.
- **PNG export** — download the 2D map at full resolution.

## Tech stack

- [Vite](https://vite.dev/) for the dev server and build
- TypeScript in strict mode
- React 19 for the UI shell
- Canvas 2D for the map renderer
- Three.js with [React Three Fiber](https://r3f.docs.pmnd.rs/),
  [drei](https://drei.docs.pmnd.rs/) and
  [postprocessing](https://github.com/pmndrs/postprocessing) for the 3D view
- pnpm for package management

Everything visual is generated at runtime — no HDR maps, textures or model
files are downloaded. Shareable links work offline.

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

- Seed, size, and sea level update live; *Generate* applies a typed seed
  immediately (otherwise it debounces). *Download PNG* exports the map.

**3D island**

- **Drag** to orbit, **scroll** to zoom.
- **WASD** / arrow keys to pan, **Shift** to sprint. Keyboard panning is
  ignored while typing in a form field.
- **F** toggles fullscreen; **Escape** exits. The HUD offers seed, sea level,
  quality and exit.
- Choose **Low**, **Medium** or **High** quality in the panel or HUD.

| | Low | Medium | High |
| --- | --- | --- | --- |
| Mesh segments | 192 | 320 | 512 |
| Trees / rocks | 350 / 150 | 1000 / 400 | 2200 / 800 |
| Shadow map | off | 2048 | 4096 |
| DPR cap | 1 | 1.5 | 2 |
| Effects | off | SMAA + bloom | + SSAO + vignette |

## How it works

1. `src/terrain/noise.ts` — seeded hashing, a mulberry32 PRNG, 2D value noise
   and fractal Brownian motion (fBm).
2. `src/terrain/island.ts` — samples fBm over the map, warps the coordinates for
   a ragged coastline, applies a radial falloff and normalises to `[0, 1]`.
3. `src/terrain/palette.ts` — elevation → colour ramps for water, land and
   seabed, all relative to the current sea level.
4. `src/renderers/canvas2d.ts` — paints the heightmap into an `ImageData` buffer
   with hillshading.
5. `src/renderers/three/terrain.ts` — converts the heightmap into a
   smooth-shaded `BufferGeometry` with bilinear sampling and baked vertex
   colours.
6. `src/renderers/three/biomes.ts` and `scatter.ts` — classify terrain by
   height, slope and seeded moisture, then place trees and rocks deterministically.
7. `src/renderers/three/heightTexture.ts` and `textures.ts` — pack the heightmap
   into a depth texture and generate a tileable ripple normal map.
8. `src/components/three/Water.tsx` — shader-based water using those textures.
9. `src/components/three/Lighting.tsx` — soft shadows, procedural sky IBL and
   sun/fill lighting.

Terrain generation is decoupled from rendering and from React. `generateIsland()`
returns a plain `{ seed, size, seaLevel, heights }` object, so both renderers
consume the same data. React owns only the shell: `useIsland` memoises the
heightmap on seed/size (sea-level changes just recolour), and the Three.js view
is lazy-loaded so its bundle never ships in the 2D path.

## Project layout

```
src/
├── main.tsx                  # React entry point
├── App.tsx                   # state, URL hash sync, view switching
├── components/
│   ├── ControlPanel.tsx      # seed/size/sea-level/quality/actions
│   ├── IslandCanvas.tsx      # imperative 2D canvas rendering
│   ├── StatusBar.tsx
│   ├── ViewToggle.tsx
│   └── three/
│       ├── Scene3D.tsx       # R3F canvas and quality wiring
│       ├── TerrainMesh.tsx
│       ├── Vegetation.tsx    # instanced forests
│       ├── Rocks.tsx         # instanced rocks
│       ├── InstancedProps.tsx
│       ├── Water.tsx         # procedural water shader
│       ├── Lighting.tsx      # sky IBL, sun, shadows
│       ├── PostFX.tsx        # quality-gated effects
│       ├── CameraRig.tsx     # WASD pan
│       └── FullscreenHud.tsx
├── hooks/
│   ├── useIsland.ts
│   ├── useHashState.ts
│   └── useFullscreen.ts
├── terrain/
│   ├── noise.ts
│   ├── island.ts
│   └── palette.ts
├── renderers/
│   ├── canvas2d.ts
│   └── three/
│       ├── constants.ts
│       ├── terrain.ts
│       ├── biomes.ts
│       ├── scatter.ts
│       ├── propGeometry.ts
│       ├── heightTexture.ts
│       └── textures.ts
├── types.ts
├── style.css
└── vite-env.d.ts
```

## Roadmap

- [x] Three.js renderer (3D terrain view)
- [x] Orbit + WASD camera controls
- [x] Fullscreen immersive view
- [x] Soft shadows, sky IBL and ACES tone mapping
- [x] Instanced vegetation and rocks
- [x] Procedural water with foam and ripples
- [x] Quality-gated SSAO, bloom and SMAA
- [ ] Planar water reflections and higher-fidelity shoreline foam
- [ ] Terrain LOD and erosion for finer mountains
- [ ] Rivers, beaches and richer biome variation
- [ ] Export heightmap data (JSON / raw)
