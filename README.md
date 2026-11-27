# Classic Cars Showcase

![Classic Cars Showcase](docs/preview.jpg)

A cinematic classic cars showcase combining dual-wave scroll typography, seamless GSAP Flip image-to-editorial detail transitions, and an infinite per-car gallery filmstrip.

## Features

- **Dual-Wave Scroll Showcase:** Synchronized brand & model wave columns with a centered car preview (`GSAP` + `ScrollTrigger` + `ScrollSmoother`).
- **Editorial Detail Transition:** Smooth `Flip` & `SplitText` transition from the center car thumbnail into the detail view (`← back` / `ESC` to return).
- **Per-Car Infinite Gallery:** Horizontal drag & full-screen wheel-scrollable thumbnail strip displaying each car's multi-photo collection (`90` curated images across `10` classic cars).

## Stack

- **Vite**
- **GSAP** (`ScrollTrigger`, `ScrollSmoother`, `Flip`, `SplitText`)

## Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
