# Iconary

**An icon library you can touch.** 64 icons, each drawn once and made in eight 3D materials.

![Iconary home page](docs/screenshots/hero.jpg)

## Overview

Iconary is an interactive 3D icon library. Every icon starts as one flat drawing. A *pack* then decides how it is made: sewn in thread, blown up in foil, cut from card, tiled, poured in enamel, and so on. Icons can be searched, recoloured, turned around and downloaded as SVG, PNG or a 3D model.

The layout and mood are inspired by the [Font Awesome icons page](https://fontawesome.com/icons): bright flat cards with a thick edge, a large search field, a gallery of packs and a searchable grid. The icons, 3D models, code and texts are original, and the project is not affiliated with Font Awesome.

## Project Objectives

- Turn an icon library into a place to explore, without losing speed or clarity.
- Generate all 3D icons from a single set of drawings instead of modelling each one.
- Keep the 3D scene and the HTML page aligned, so text stays selectable, searchable and accessible.
- Provide files that can be used in other projects.

## Features

| Feature | Description |
| --- | --- |
| 64 original icons | Eight categories with eight icons each, most with a second colour |
| Eight packs | Every icon is available in every pack |
| Live search | Filters by name, category and subject; matching icons glide to their new place |
| Pack switching | Icons turn over and come back in the new material |
| Interactive models | An embroidery hoop, a balloon pump and a craft knife react to the pointer |
| Workshop | Turn an icon, change its pack, colours and thickness |
| Export | SVG, transparent PNG, binary glTF (`.glb`) and SVG code to the clipboard |
| Drawing pad | A 16 × 16 grid with two colours, usable with mouse, touch or keyboard |
| Import | SVG and transparent PNG files up to 1 MB become 3D icons |
| Your kit | Up to 24 designs saved in the browser, downloadable as one SVG sprite |

### The packs

| Pack | How it is made |
| --- | --- |
| Block | Solid shape with rounded edges |
| Cube | Small bricks on a grid |
| Papercut | Up to four stacked sheets on a backing card |
| Mosaic | Glazed tiles cut to the outline and set in grout |
| Balloon | Foil inflated by solving a membrane under pressure |
| Wire | Metal rod bent along the outline |
| Stitch | Rows of thread and a sewn border on felt |
| Enamel | Glossy colour inside a metal rim |

## Technologies Used

| Technology | Version | Role |
| --- | --- | --- |
| Angular | 22.3 | Standalone components, signals, zoneless change detection |
| Vite | 8.4 | Development server and production build |
| Analog Vite plugin | 3.2 | Compiles Angular inside Vite |
| TypeScript | 6.0 | Application language |
| Three.js | 0.187 | 3D rendering |
| Angular Three | 5.1 | Three.js scenes as Angular templates |
| GSAP | 3.15 | Transitions and model animations |
| Lenis | 1.3 | Smooth scrolling |
| Earcut | 3.3 | Triangulation of icon faces |
| Rubik | 5.3 (Fontsource) | Typeface, served with the site |

## UI/UX Design

- **Real trays.** Each card is a 3D slab that rises when pointed at and sinks when pressed.
- **Names made of their material.** Pack names and the main title are built letter by letter in 3D.
- **Flat colour, real light.** Card tops keep their exact CSS colour; depth comes from shadows and materials.
- **Accessibility.** Native buttons, radio groups and dialog, visible focus, a skip link and a keyboard-operated drawing grid.
- **Reduced motion.** Smooth scrolling and decorative animation are switched off when the system asks for it.
- **Fallback.** Without WebGL, the page shows flat SVG icons on CSS cards. PNG and 3D export are then unavailable.

## Project Architecture

```mermaid
flowchart LR
  A[Drawing: distance functions] --> B[Web worker]
  F[Pixel grid or imported file] --> B
  B --> C[SVG outlines]
  B --> D[3D geometry per pack]
  D --> E[Page scene]
  D --> G[Workshop]
  H[HTML elements] -- measured positions --> E
```

1. **Drawing.** Icons are described with signed distance functions in `src/app/icons`.
2. **Forge.** Workers trace the outlines and build the geometry of the chosen pack.
3. **Stage.** Directives register HTML elements. One canvas behind the page places objects at their measured positions, using a camera that maps one unit to one CSS pixel.
4. **State.** A signal-based store holds the search, category, pack, open design and kit.

## Installation

Requires [Node.js](https://nodejs.org/) and npm. The project was developed with Node.js 26; the tests run TypeScript directly, so they need a version that supports it.

```bash
cd iconary
npm install
```

## Getting Started

```bash
npm run dev
```

Open `http://localhost:5295`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create the production build in `dist` |
| `npm run preview` | Serve the production build |
| `npm run typecheck` | Check types and templates |
| `npm test` | Test the drawings and the geometry of all packs |

## Project Structure

```text
iconary/
├── docs/screenshots/     Images used in this file
├── public/               Favicon
├── src/
│   ├── app/
│   │   ├── core/         Store, export, colours, scrolling
│   │   ├── forge/        Packs, geometry builders and worker
│   │   ├── icons/        Drawings, tracing, curve fitting, import
│   │   ├── sections/     Page sections
│   │   ├── stage/        Page scene, camera, materials and models
│   │   ├── ui/           Pack picker and 3D words
│   │   ├── workshop/     Icon editor dialog
│   │   └── app.ts        Root component
│   ├── main.ts
│   └── styles.css
├── tests/                Geometry tests
├── index.html
└── vite.config.ts
```

## Configuration

No environment variables or API keys are needed.

| Setting | File |
| --- | --- |
| Port, base path and code splitting | `vite.config.ts` |
| Pack names and default colours | `src/app/forge/packs.ts` |
| Icons and categories | `src/app/icons/library.ts` |
| Page colours and spacing | `src/styles.css` |

## Screenshots & Preview

| Highlights | Packs |
| --- | --- |
| ![Feature cards](docs/screenshots/features.jpg) | ![Pack gallery](docs/screenshots/packs.jpg) |

| Library | Workshop |
| --- | --- |
| ![Icon library in the Mosaic pack](docs/screenshots/library.jpg) | ![Workshop](docs/screenshots/workshop.jpg) |

| Drawing pad | Mobile |
| --- | --- |
| ![Drawing pad](docs/screenshots/draw.jpg) | <img src="docs/screenshots/mobile.jpg" alt="Mobile layout" width="260"> |

## Video Presentation

A video presentation is not available yet.

## Performance & Optimization

- Geometry is built in up to two web workers and cached, with unused entries released.
- The page uses one canvas. Objects far from the window are not drawn.
- Rendering stops when nothing moves.
- The page scene and workshop load separately from the main interface.
- Pixel density and shadow resolution are limited, with a smaller shadow map on touch devices.

## Responsive Design

The layout was checked at 1440, 820 and 390 pixels wide in an emulated browser. Cards change from three columns to one, the library adapts its columns, and the workshop places its controls below the model on small screens. 3D objects follow the size of their HTML elements.

## Security

- There is no backend, account or tracking code. Drawings and saved icons stay in the browser.
- Imported files are limited by type and size and are only drawn as images, so scripts inside an SVG do not run.
- Saved data is checked before use, and names are escaped in exported SVG files.

## Future Improvements

- More icons and categories
- Import and export of a complete kit
- Animated exports
- Tests for the interface

## Author

Dhia Eddine Saied - Full Stack Developer and UI/UX Designer

* GitHub: [@dhiasaied](https://github.com/dhiasaied)
* LinkedIn: [saied-dhia](https://www.linkedin.com/in/saied-dhia)
* TikTok: [@devdhia](https://www.tiktok.com/@devdhia)

## License

© Dhia Eddine Saied — All Rights Reserved.
