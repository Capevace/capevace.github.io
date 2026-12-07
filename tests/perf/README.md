# Performance budgets

`npm run test:perf` loads the production build and fails when the home page
gets slower or heavier than these budgets (`home.perf.spec.ts`):

| | phone | desktop | iphone |
|---|---|---|---|
| intro (first 8 s) | ≥ 50 fps, ≤ 8 % stutter | ≥ 50 fps, ≤ 6 % | ≥ 50 fps, ≤ 8 % |
| idle (grid, sun, palms moving) | ≥ 55 fps, ≤ 3 % stutter | same | same |
| home → MateffyOS transition | ≥ 45 fps, ≤ 8 % stutter | same | same |
| main thread busy while idle | ≤ 20 % | ≤ 10 % | – |
| total blocking time while loading | ≤ 700 ms | ≤ 650 ms | – |
| transferred, all / JavaScript | ≤ 1400 KB / ≤ 350 KB | same | same |

A "stutter" is a frame that took longer than 25 ms (1.5 frames at 60 Hz).

- **phone**: Chromium on a Pixel 7 screen with the CPU slowed down 4× (the
  Lighthouse mobile setting).
- **desktop**: Chromium at 1440×900 with the CPU slowed down 2×.
- **iphone**: WebKit (Safari's engine) on an iPhone 13 screen. WebKit can't be
  CPU-throttled, so only frame rate and bytes are checked.

Chromium runs on the GPU (`--use-angle=metal`), like a real browser. Without
a GPU, headless Chromium draws WebGL with SwiftShader on the CPU, which says
nothing about real devices, so the suite needs a Mac (locally, or a macOS
runner in CI). `PERF_BASE_URL=http://localhost:4180 npm run test:perf`
measures another server, e.g. an older build, for comparison.

The original SVG/CSS-filter home page (before the WebGL scene) fails these
budgets: 7–8 fps in Safari's engine, 3 fps for the phone transition, 8.9 MB
downloaded on iPhones (the music preloaded).
