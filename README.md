# Island Generator

A procedural island generator built with Vite and Canvas 2D. Type a seed, get
the same island every time.

![Island Generator](docs/preview.png)

## Features

- **Seeded, reproducible islands** — the same seed always produces the same map.
- **Organic coastlines** — fractal noise combined with a domain-warped radial
  falloff, so islands are centred but never circular.
- **Elevation shading** — a water/land colour ramp plus slope-based hillshading.
- **Live controls** — seed, map size (256/512/1024), and sea level.
- **Shareable links** — the current island is encoded in the URL hash.
- **PNG export** — download the current map at full resolution.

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
| `pnpm build` | Build a production bundle into `dist/` |
| `pnpm preview` | Preview the production build locally |

## How it works

1. `src/terrain/noise.js` — seeded hashing, a mulberry32 PRNG, 2D value noise,
   and fractal Brownian motion (fBm).
2. `src/terrain/island.js` — samples fBm over the map, warps the coordinates for
   a ragged coastline, multiplies by a radial falloff to form an island, and
   normalises the result to `[0, 1]`.
3. `src/terrain/palette.js` — maps elevation to colour with separate water and
   land ramps relative to the current sea level.
4. `src/renderers/canvas2d.js` — paints the heightmap into an `ImageData`
   buffer with simple hillshading.

Terrain generation is intentionally decoupled from rendering. `generateIsland()`
returns a plain `{ seed, size, seaLevel, heights }` object and knows nothing
about the canvas, so a 3D renderer can be added alongside the 2D one without
touching the generator.

## Project layout

```
src/
├── main.js              # wires controls → generator → renderer
├── style.css
├── terrain/
│   ├── noise.js         # seeded PRNG + noise + fBm
│   ├── island.js        # heightmap generation
│   └── palette.js       # elevation → colour
├── renderers/
│   └── canvas2d.js      # heightmap → canvas
└── ui/
    └── controls.js      # form state and events
```

## Roadmap

- [ ] Better terrain: ridged noise for mountain ranges, erosion, rivers
- [ ] Biome and coastline detail
- [ ] Three.js renderer (3D terrain view)
- [ ] Export heightmap data (JSON / raw)
