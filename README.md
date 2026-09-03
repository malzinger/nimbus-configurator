# Nimbus One · 3D Product Configurator

Real-time 3D configurator for a (fictional) pair of over-ear headphones. Pick colours, finishes, cushion materials and accents, add an engraving, watch the price update, share the exact build as a link, save a print-resolution image, or place it on your desk in AR.

[![CI](https://github.com/malzinger/nimbus-configurator/actions/workflows/ci.yml/badge.svg)](https://github.com/malzinger/nimbus-configurator/actions/workflows/ci.yml)

**Live demo:** https://malzinger.github.io/nimbus-configurator/ · **Stack:** React 19, TypeScript, react-three-fiber, three.js, Zustand, Zod, Vite 8, Vitest

![Nimbus One configurator: midnight anodised shell, tan nappa cushions, gold accents](docs/hero.png)

| Sage · velour · copper         | Burgundy gloss · black chrome          | Mobile layout                     |
| ------------------------------ | -------------------------------------- | --------------------------------- |
| ![Sage variant](docs/sage.png) | ![Burgundy variant](docs/burgundy.png) | ![Mobile layout](docs/mobile.png) |

## What it does

- **Live material morphs.** Colour and surface parameters (roughness, metalness, clearcoat, sheen) ease toward the new preset instead of snapping.
- **Procedural everything.** The product is built from primitives (lathe, torus, cylinders); leather grain and fabric sheen come from generated noise; studio lighting is a set of light panels baked into an environment map. Zero binary assets, no CDN calls.
- **URL as the source of truth.** Every change is mirrored into the query string with `replaceState`; opening a link restores the exact build. Broken links degrade to defaults field by field.
- **Pricing engine as a pure function** with a per-line breakdown and localised currency formatting (EN / DE).
- **Engraving** rendered to a canvas texture and etched onto the right ear cup; light or dark etching is chosen from the shell colour's luminance.
- **Print-resolution image export**, rendered off-screen at 2400 × 1500 and composited onto the studio gradient.
- **AR on phones.** Android Chrome: WebXR with hit-test placement at true scale. iPhone and iPad: USDZ exported on the fly and opened in AR Quick Look. Desktop: a QR code that carries the current configuration.
- **Accessible controls.** Swatches and choices are real radio groups with roving tabindex and arrow-key navigation; language toggle, reduced-motion support, visible focus.

## Architecture

```mermaid
flowchart LR
  URL[(Address bar)] <-->|decode / replaceState| Store[Zustand store]
  Store --> UI[Panel · Summary · Actions]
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
- `src/scene` — the three.js side: geometry, procedural textures, material presets, studio lighting, camera rig, AR bridge.
- `src/ui` — React components; they only talk to the store and to the pure modules.

## Decisions worth explaining

| Decision                                | Why                                                                                                                        |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Procedural model instead of a glTF file | Keeps the repo asset-free and reviewable. Swapping in a Blender export later is a change to one file, `Headphones.tsx`.    |
| Light panels instead of an HDRI         | No multi-megabyte download, deterministic look, and the environment map is rendered once at startup.                       |
| URL over local state                    | Shareable, bookmarkable, testable without a browser, and back/forward come for free.                                       |
| Zod with `.catch()` per field           | A broken link should open with sane defaults, not an error page.                                                           |
| Zustand, not React context              | Three.js code outside the React tree (AR, snapshot) can read the store imperatively.                                       |
| No post-processing                      | Bloom and SSAO look great in demos and cost frames on phones; contact shadows plus a good environment map carry the scene. |
| React Compiler lint rules on            | All three.js mutation lives in small plain functions; the React side stays declarative.                                    |

## Getting started

```bash
npm install
npm run dev
```

| Script                                  | What it does                                                             |
| --------------------------------------- | ------------------------------------------------------------------------ |
| `npm run build`                         | Typecheck and production build (Vite 8 / Rolldown)                       |
| `npm test`                              | Vitest: pricing, URL codec, catalogue integrity, component tests         |
| `npm run lint` / `npm run format:check` | ESLint with React Compiler rules, Prettier                               |
| `npm run screenshot`                    | Renders the README images with a local Edge or Chrome via puppeteer-core |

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
