# Island Generator

A procedural island generator built with TypeScript, React, and Canvas 2D.
Type a seed, get the same island every time.

![Island Generator](docs/preview.png)

## Features

- **Seeded, reproducible islands** — the same seed always produces the same map.
- **Organic coastlines** — fractal noise combined with a domain-warped radial
  falloff, so islands are centred but never circular.
- **Elevation shading** — a water/land colour ramp plus slope-based hillshading.
- **Live controls** — seed, map size (256/512/1024), and sea level.
- **Shareable links** — the current island is encoded in the URL hash.
- **PNG export** — download the current map at full resolution.

## Tech stack

- [Vite](https://vite.dev/) for the dev server and build
- TypeScript in strict mode
- React 19 for the UI shell
- Canvas 2D for rendering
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

## How it works

1. `src/terrain/noise.ts` — seeded hashing, a mulberry32 PRNG, 2D value noise,
   and fractal Brownian motion (fBm).
2. `src/terrain/island.ts` — samples fBm over the map, warps the coordinates for
   a ragged coastline, multiplies by a radial falloff to form an island, and
   normalises the result to `[0, 1]`.
3. `src/terrain/palette.ts` — maps elevation to colour with separate water and
   land ramps relative to the current sea level.
4. `src/renderers/canvas2d.ts` — paints the heightmap into an `ImageData`
   buffer with simple hillshading.

Terrain generation is intentionally decoupled from rendering and from React.
`generateIsland()` returns a plain `{ seed, size, seaLevel, heights }` object and
knows nothing about the canvas or the UI, so a 3D renderer can be added
alongside the 2D one without touching the generator.

The React layer only owns the shell: `useIsland` memoises the heightmap on
seed/size (sea-level changes just recolour), and `IslandCanvas` paints into a
canvas ref inside an effect rather than re-rendering through React.

## Project layout

```
src/
├── main.tsx              # React entry point
├── App.tsx               # state, URL hash sync, layout
├── components/
│   ├── ControlPanel.tsx  # seed/size/sea-level/actions
│   ├── IslandCanvas.tsx  # imperative canvas rendering
│   └── StatusBar.tsx
├── hooks/
│   ├── useIsland.ts      # params → memoised island
│   └── useHashState.ts   # read/write shareable URL state
├── terrain/
│   ├── noise.ts          # seeded PRNG + noise + fBm
│   ├── island.ts         # heightmap generation
│   └── palette.ts        # elevation → colour
├── renderers/
│   └── canvas2d.ts       # heightmap → canvas
├── types.ts              # shared types and defaults
├── style.css
└── vite-env.d.ts
```

## Roadmap

- [ ] Better terrain: ridged noise for mountain ranges, erosion, rivers
- [ ] Biome and coastline detail
- [ ] Three.js renderer (3D terrain view)
- [ ] Export heightmap data (JSON / raw)
