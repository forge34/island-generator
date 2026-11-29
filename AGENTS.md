# AGENTS.md

Guidance for agents working in this repository.

## Project

Island Generator — procedural islands generated from a seed, viewable as a
shaded 2D heightmap or an explorable 3D island.

- Repository: `github.com/forge34/island-generator`, default branch `main`
- Stack: Vite 8, pnpm 12, TypeScript 7 (strict), React 19, Three.js 0.187,
  React Three Fiber 9, drei, postprocessing
- No external assets: sky, textures, normal maps and props are generated at
  runtime, so shareable links work offline

## Commands

```bash
pnpm install
pnpm dev          # Vite dev server
pnpm typecheck    # tsc --noEmit
pnpm build        # typecheck, then vite build
pnpm preview      # serve dist/
```

Always run `pnpm typecheck` and `pnpm build` before committing.

## Architecture

### Core (pure, framework-free)

`src/terrain/` is deterministic and knows nothing about React, three or the
DOM:

- `noise.ts` — FNV-1a seed hashing, mulberry32 PRNG, value noise, fBm
- `island.ts` — `generateIsland()` returns
  `{ seed, numericSeed, size, seaLevel, heights: Float32Array, min, max }`
- `palette.ts` — water, land and seabed colour ramps relative to sea level

`src/renderers/` also stays framework-free:

- `canvas2d.ts` — paints the heightmap into an `ImageData` buffer
- `three/terrain.ts` — heightmap → smooth-shaded `BufferGeometry`
- `three/biomes.ts` — terrain classification from height, slope, moisture
- `three/scatter.ts` — seeded tree/rock transforms
- `three/propGeometry.ts` — merged low-poly tree/rock geometry
- `three/heightTexture.ts`, `three/textures.ts` — depth texture and ripple map

### React shell

- `src/main.tsx` mounts `<App>`; `src/App.tsx` owns state and view switching.
- `src/hooks/useIsland.ts`, `useHashState.ts`, `useFullscreen.ts`.
- `src/components/` holds the panel, canvas, status and view toggle.
- `src/components/three/` holds the R3F scene: `Scene3D`, `TerrainMesh`,
  `Vegetation`, `Rocks`, `InstancedProps`, `Water`, `Lighting`, `PostFX`,
  `CameraRig`, `FullscreenHud`.

## Invariants

- **Determinism:** the same seed must always produce the same island, forest
  and rock layout. All randomness derives from `hashSeed(seed)` or a seeded
  `mulberry32`; never use `Math.random()` in generation or scattering.
- **Generation is pure:** no imports from React, three or the DOM in
  `src/terrain/` or `src/renderers/`.
- **Lazy 3D:** the Three.js/R3F scene is `React.lazy`-loaded. Never import
  `three`, `@react-three/fiber`, `@react-three/drei` or postprocessing from the
  2D path or `main.tsx`; the 2D bundle must stay small.
- **Sea level is cheap:** it changes colouring only. `useIsland` memoizes the
  heightmap on seed/size/octaves and merges `seaLevel` separately, so moving
  the slider recolors without regenerating. Do not put the `Float32Array`
  heightmap in React state.
- **Canvas rendering is imperative:** `IslandCanvas` paints into a canvas ref
  inside an effect; React never re-renders the canvas itself.
- **Shareable URLs:** hash format is
  `seed=…&size=…&sea=…&view=2d|3d&quality=low|medium|high`. Keep it backward
  compatible.
- **No external assets:** do not add CDN HDRIs, downloaded textures or model
  files.

## Conventions

- ES modules with extensionless relative imports; TypeScript strict mode with
  `noUnusedLocals` and `noUnusedParameters` enabled.
- Conventional commit messages, one logical change per commit; push `main`
  when the work is verified.
- Docs and screenshots live in `docs/`. `docs/architecture-overview.drawio`
  and `docs/architecture-3d-pipeline.drawio` are native, editable draw.io XML.
- Keep diagram layers and role colours consistent: core blue, services/UI
  green, data yellow, external purple, dark text, slate connectors.

## Known gotchas

- Three r187 removed `PCFSoftShadowMap` — use
  `<Canvas shadows={{ type: THREE.PCFShadowMap }}>`.
- A custom `ShaderMaterial` must **not** include
  `tonemapping_pars_fragment` or `colorspace_pars_fragment`; three injects them
  automatically. Only include the apply chunks at the end of `main()`:
  `#include <tonemapping_fragment>` and `#include <colorspace_fragment>`.
- Use `UnsignedByteType`/`RedFormat` for the height data texture so linear
  filtering works without float-texture extensions.
- Headless WebGL checks need
  `google-chrome --headless=new --no-sandbox --enable-unsafe-swiftshader`.
  Plain `--virtual-time-budget` screenshots can be blank before the lazy 3D
  chunk renders; use CDP (`Page.captureScreenshot`) instead. Hash-only
  navigation does not remount React — force a real navigation with a
  cache-busting query parameter.
- draw.io CLI on this machine: `drawio -x -f png -b 20 --disable-gpu -o out.png in.drawio`.
  Keep the diagram grid strict: only short arrows between adjacent nodes,
  never long connectors across layers or through boxes. If a relationship
  cannot be drawn cleanly, put it in a node label instead.

## Adding a renderer or scene feature

1. Add the pure data/geometry builder under `src/renderers/` with no React or
   DOM dependency; keep it deterministic from the `Island` object.
2. Add a thin React component under `src/components/three/` that consumes the
   result via `useMemo` and disposes GPU resources on change/unmount.
3. Mount it from `Scene3D.tsx`; wire new controls through `ControlPanel` /
   `FullscreenHud` and `App`, and add state to the URL hash if shareable.
4. Keep heavy imports inside the lazy 3D chunk.

## Verification checklist

1. `pnpm typecheck`
2. `pnpm build`
3. Headless screenshot of both 2D and 3D views; confirm no shader/WebGL or
   console errors.
4. Reload with the same seed and confirm the island and props are identical.
5. Commit, then `git push origin main`.
