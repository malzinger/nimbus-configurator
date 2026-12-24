# Nimbus One · 3D Product Configurator

Real-time 3D configurator for a (fictional) pair of over-ear headphones. Pick colours, finishes, cushion materials and accents, add an engraving, take the ear cup apart, watch the price update, share the exact build as a link, save a print-resolution image, or place it on your desk in AR.

[![CI](https://github.com/malzinger/nimbus-configurator/actions/workflows/ci.yml/badge.svg)](https://github.com/malzinger/nimbus-configurator/actions/workflows/ci.yml)

**Live demo:** https://malzinger.github.io/nimbus-configurator/ · **Stack:** React 19, TypeScript, react-three-fiber, three.js, Zustand, Zod, Vite 8, Vitest

![Nimbus One configurator: midnight anodised shell, tan nappa cushions, gold accents](docs/hero.png)

| Look inside                                      | Burgundy gloss, black chrome           | Phone                             |
| ------------------------------------------------ | -------------------------------------- | --------------------------------- |
| ![Exploded view of the ear cup](docs/inside.png) | ![Burgundy variant](docs/burgundy.png) | ![Mobile layout](docs/mobile.png) |

![Sage variant with cream velour cushions and copper accents](docs/sage.png)

## What it does

- **The camera follows the choice.** Each option group has its own shot: opening "Cushions" turns the ear cups to show the leather, "Engraving" moves in on the face plate. The softboxes travel with the camera, so every shot is lit.
- **The page wears the product's colour.** Every shell colour is photographed on paper of its own hue. A new colour climbs the product like dye in paper while the whole studio cross-fades.
- **Look inside.** The right ear cup comes apart into its eight layers, from the cushion to the circuit board, with captions that stay attached to the parts.
- **Rendered material samples.** The swatches are small photographs of the real materials, shot by the same renderer in the same light, not flat colour chips.
- **Procedural everything.** Shell, yoke, cushions with seams and stitches, circuit board: all geometry is generated in code from superellipse outlines and rounded profiles. Leather, velour, bead-blasted and turned surfaces are generated normal maps. No model file, no image textures, no CDN calls.
- **URL as the source of truth.** Every change is mirrored into the query string with `replaceState`; opening a link restores the exact build. Broken links degrade to defaults field by field. `?lang=de|en` lets an embedding page choose the language.
- **Pricing engine as a pure function** with a per-line breakdown and localised currency formatting (EN / DE).
- **Engraving** rendered to a canvas texture that follows the dish of the face plate; light or dark etching is chosen from the shell colour's luminance.
- **Print-resolution image export**, rendered off-screen at 2400 × 1500 and composited onto the studio paper.
- **AR on phones.** Android Chrome: WebXR with hit-test placement at true scale. iPhone and iPad: USDZ exported on the fly and opened in AR Quick Look. Desktop: a QR code that carries the current configuration.
- **Accessible controls.** Option groups are tabs, options are radio groups, both with roving tabindex and arrow keys; text contrast is unit-tested for every studio colour; reduced motion is respected, focus is visible.

## Architecture

```mermaid
flowchart LR
  URL[(Address bar)] <-->|decode / replaceState| Store[Zustand store]
  Store --> UI[Dock · Header · Captions]
  Store --> Scene[react-three-fiber scene]
  Catalog[(catalog.ts)] --> Schema[Zod schema]
  Catalog --> Pricing[pricing.ts]
  Schema --> URL
  Pricing --> UI
  Scene --> Snapshot[PNG export]
  Scene --> AR[WebXR · USDZ]
```

- `src/config` — catalogue, Zod schema, pricing and URL codec. Pure TypeScript, unit-tested, no React.
- `src/store` — Zustand store plus the URL sync that hydrates it and mirrors changes back.
- `src/scene` — the three.js side: `shape/` builds the geometry, `materials.ts` holds the surface presets and the colour wave, `studioLight.ts` bakes the softboxes, `shots.ts` lists the camera positions, `FloorShadow.tsx` paints the floor shadow, `ar/` starts AR.
- `src/ui` — React components; they only talk to the store and to the pure modules.

## Decisions worth explaining

| Decision                                | Why                                                                                                                                                                             |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Procedural model instead of a glTF file | Keeps the repo asset-free and reviewable, and every part can be moved, opened and re-coloured on its own.                                                                       |
| Softboxes instead of an HDRI            | No multi-megabyte download and full control over where a highlight falls. One environment map per studio colour is baked while the page is idle, so a click costs nothing.      |
| One shader program for all surfaces     | Every surface carries a normal map (smooth ones a flat pixel) and never drops clearcoat, sheen or anisotropy to zero. Changing a material changes numbers, it never recompiles. |
| Own floor shadow                        | The product is flattened onto the floor along the light and blurred by its height: sharp at the contact, soft further out. It is only redrawn while something moves.            |
| Own tone mapping                        | The neutral operator of three.js crushes dark colours; graphite and midnight lost their shape.                                                                                  |
| No post-processing                      | Bloom and SSAO cost frames on phones; good light and a real shadow carry the scene.                                                                                             |
| URL over local state                    | Shareable, bookmarkable, testable without a browser, and back/forward come for free.                                                                                            |
| Zod with `.catch()` per field           | A broken link should open with sane defaults, not an error page.                                                                                                                |
| Zustand, not React context              | Three.js code outside the React tree (AR, snapshot) can read the store imperatively.                                                                                            |
| React Compiler lint rules on            | All three.js mutation lives in small plain functions; the React side stays declarative.                                                                                         |

## Getting started

```bash
npm install
npm run dev
```

| Script                                  | What it does                                                                       |
| --------------------------------------- | ---------------------------------------------------------------------------------- |
| `npm run build`                         | Typecheck and production build (Vite 8 / Rolldown)                                 |
| `npm test`                              | Vitest: pricing, URL sync, catalogue, contrast, camera shots, AR model, components |
| `npm run lint` / `npm run format:check` | ESLint with React Compiler rules, Prettier                                         |
| `npm run screenshot`                    | Renders the README images with a local Edge or Chrome via puppeteer-core           |

CI runs lint, format check, typecheck, tests and build on every push and pull request (`.github/workflows/ci.yml`); on `main` the same workflow deploys `dist/` to GitHub Pages. The build assumes the `/nimbus-configurator/` base path; set `BASE_PATH=/` for a custom domain or another host.

## AR notes

| Platform              | Path                                                        | Status                            |
| --------------------- | ----------------------------------------------------------- | --------------------------------- |
| Android, Chrome       | WebXR `immersive-ar` with `hit-test` and `dom-overlay`      | implemented, awaiting device test |
| iPhone / iPad, Safari | USDZ from three's `USDZExporter`, opened via `<a rel="ar">` | implemented, awaiting device test |
| Desktop               | QR code to the current configuration with `?ar=1`           | working                           |

WebXR needs HTTPS (or localhost). The model is authored in real-world metres, so it appears at true size.

## Roadmap

- Load the product from a Blender-authored glTF with `KHR_materials_variants`, keeping the procedural model as fallback
- Server-rendered share images (Open Graph tags per configuration)
- Checkout hand-off to a shop backend, price rules from a headless commerce API
- Playwright end-to-end test for the share → open link → same price flow

## License

MIT. "Nimbus" and "Nimbus One" are fictional; no affiliation with any real brand.
