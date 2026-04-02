# agents.md — Project Guide for AI Agents

This document describes the technical architecture, conventions, and priorities of this project. Read this before making any changes.

## What This Is

Personal portfolio website for Lukas Mateffy at [mateffy.me](https://mateffy.me). It's a synthwave/retro-themed site with a heavily animated SVG scene (sun, mountains, grid floor, palm trees, server racks, a Ferrari video), a retro "Lazer84" font logo, and an about page with a timeline. The visual identity is critical — this is not a generic site.

## Tech Stack

| Layer | Tool | Version |
|---|---|---|
| Runtime / Package manager | **Bun** | 1.3+ |
| Bundler / Dev server | **Vite** | 6.2 |
| UI framework | **React** | 19.2 |
| Language | **TypeScript** | 5.8 |
| Animation | **Framer Motion** | 12.34 |
| CSS | **Tailwind CSS v4** (browser CDN build) | 4.x |
| Routing | **wouter** (planned, see `plan.md`) | 3.x |
| Deployment | **GitHub Pages** (static files) | — |

### Bun, Not npm

Use `bun` for all package management and script execution. The project is transitioning from npm to bun.

```bash
# Install dependencies
bun install

# Dev server
bun run dev

# Production build
bun run build

# Preview build
bun run preview
```

If you see a `package-lock.json`, that's legacy. Use `bun.lockb` / `bun.lock` going forward. Do not run `npm install` or `npm run`.

### Tailwind CSS via CDN

Tailwind is loaded as a **browser build from CDN** in `index.html`, not via PostCSS or a Vite plugin:

```html
<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
```

Custom theme tokens are defined in a `<style type="text/tailwindcss">` block in `index.html`. There is no `tailwind.config.js` or `postcss.config.js`. The `@apply` directives in `assets/style.css` work because the browser build processes them at runtime.

This means: do not add `tailwindcss` as a dependency or configure PostCSS. The CDN approach is intentional — it keeps the build simple and avoids build-time CSS processing.

### Import Maps

The prerendered HTML uses import maps to load React from `esm.sh`:

```html
<script type="importmap">
  { "imports": {
    "react-dom/": "https://esm.sh/react-dom@^19.2.4/",
    "react/": "https://esm.sh/react@^19.2.4/",
    "react": "https://esm.sh/react@^19.2.4"
  }}
</script>
```

This is part of the HTML template. Vite bundles React normally during build; the import map is for the prerendered HTML's module loading.

## Build Process

The build is a two-phase process:

```bash
bun run build
# Phase 1: bun run build:client → vite build --ssrManifest --outDir dist/client
# Phase 2: bun run build:prerender → node prerender.js
```

### Phase 1: Client Build

Standard Vite production build. Outputs bundled JS, CSS, and assets to `dist/client/`. The `--ssrManifest` flag generates a manifest for SSR preloading (used by the prerender step).

Asset filenames use deterministic names without hashes: `assets/[name].js`, `assets/[name][extname]`. This is configured in `vite.config.ts`.

### Phase 2: Prerendering (SSG)

`prerender.js` generates static HTML files by:

1. Spinning up a Vite dev server in middleware mode
2. Using `vite.ssrLoadModule('/entry-server.tsx')` to compile and load the server entry
3. Calling `render(url)` which runs `renderToString(<App />)` wrapped in a router with the given path
4. Reading the client build's `index.html` template
5. Stripping Vite's module preload polyfill and CSS link tags
6. Rewriting asset paths from `/assets/` to absolute `/client/assets/` paths
7. Injecting the rendered HTML into `<div id="root">`
8. Writing the output to `dist/` (one HTML file per route, plus a `404.html` fallback)

**Entry points:**
- `entry-server.tsx` — server entry, exports `render(url)` using `renderToString`. Wraps `<App>` in a `<Router ssrPath={url}>` for route-aware SSR.
- `index.tsx` — client entry, uses `hydrateRoot` (not `createRoot`) to attach React to the prerendered HTML.

### Output Structure

```
dist/
  index.html            — Prerendered home page
  about/index.html      — Prerendered about page
  404.html              — SPA fallback (copy of index.html)
  server.png            — Copied from public/
  client/
    assets/
      index.js          — Bundled app (~340KB)
      index.css         — Minimal CSS
      ferrari-transparent-2.webm
      server-trimmed.png
      ...
```

## Deployment: GitHub Pages

The site is deployed as **static files** on GitHub Pages. There is no server runtime. This has several implications:

1. **No server-side routing.** Every page that should be directly accessible must have a corresponding `*.html` file in the build output. The prerender script handles this.
2. **404.html fallback.** GitHub Pages serves `404.html` for any path that doesn't match a file. We use this as an SPA fallback so client-side routing can handle unknown paths.
3. **No dynamic rendering.** All HTML is generated at build time. There's no SSR at request time.
4. **Root deployment.** The site is served from the domain root (`mateffy.me/`), not a subpath. Asset paths use absolute URLs (`/client/assets/...`).

**Do not** introduce server dependencies, API routes, or anything that requires a runtime server. If dynamic functionality is ever needed, Cloudflare Workers is the preferred option, but keep the site static whenever possible.

## SEO and Prerendering

SEO is a priority. The prerendered HTML must contain real, crawlable content:

- Each page's prerendered HTML should include the actual page content (not just an empty `<div id="root">`). The about page HTML should contain the timeline text, the home page should contain the logo text and scene SVG.
- `<title>` and meta tags should be appropriate per page.
- Schema.org microdata is used on the logo (`itemScope`, `itemType="https://schema.org/Person"`, `itemProp="givenName"`, etc.).
- The prerendered content is what search engines and LLMs see when they fetch the page. It must be meaningful.

Framer Motion renders elements at their `initial` state during SSR (since animations don't execute server-side). This means prerendered HTML shows elements in their pre-animation positions. This is fine — the content is still present in the DOM for crawlers.

## Routing

The site uses (or is transitioning to) `wouter` for lightweight client-side routing. See `plan.md` for the full migration plan.

**Key architectural decision:** The router does NOT render different component trees for different routes. Instead, all components (`RetroScene`, `AboutContent`, `Logo`) are always mounted. The current route determines a boolean (`showAbout`) that controls which components are visually active via animations. This is essential for the animation architecture — see the Animations section below.

Routes:
- `/` — Home page (retro scene visible, about content hidden)
- `/about` — About page (retro scene in exited state, about content visible)

Navigation between routes triggers the choreographed animation sequence. Direct visits to any route serve prerendered HTML with the correct content.

## Animations — READ THIS CAREFULLY

The animations are the most complex and important part of this codebase. They are the defining feature of the site. **Do not simplify, remove, or break them.**

### Architecture

All animation logic lives in these files:
- `components/RetroScene.tsx` (~975 lines) — The entire synthwave SVG scene with per-element entrance, exit, and return animations
- `components/AboutContent.tsx` — About overlay with staggered fade-in timeline entries
- `components/Logo.tsx` — Logo with fade animation, wraps `DecryptedText`
- `components/DecryptedText.tsx` — Character-by-character scramble/reveal text effect
- `assets/style.css` — CSS keyframe animations for logo entrance and decorative lines

### How Page Transitions Work

Both `<RetroScene>` and `<AboutContent>` are **always mounted** in `App.tsx`. A boolean prop controls their visual state:

1. **Home → About:** `showAbout` becomes `true`
   - `RetroScene` receives `isExiting={true}` → every element animates out (sun sinks, mountains slide, servers stagger-exit, etc.)
   - `AboutContent` receives `isVisible={true}` → `AnimatePresence` mounts it with a 0.5s delay so the scene partially clears first, then content slides up with staggered entries

2. **About → Home:** `showAbout` becomes `false`
   - `RetroScene` detects the transition via `prevIsExitingRef` and sets `isReturning=true` → all elements replay entrance animations with compressed timings (~0.5x delays)
   - The `serversAnimated` Set is cleared so server rack entrance animations replay
   - `AboutContent` receives `isVisible={false}` → `AnimatePresence` triggers exit animations

3. **Direct visit to /about:** `showAbout` is `true` from the start
   - `RetroScene` renders with `isExiting={true}` from mount → elements are in exited (hidden) positions, no animation plays
   - `AboutContent` renders visible with entrance animations
   - Logo entrance animation plays normally

### Animation Patterns Used

| Pattern | Where | Details |
|---|---|---|
| Spring physics | Server racks | `type: "spring"`, `stiffness: 400`, `damping: 25` |
| Staggered delays | Servers, timeline entries | Per-element delay calculated from array index |
| Bidirectional state | RetroScene | Three modes: entrance (slow), exit, return (compressed) |
| AnimatePresence | Logo, AboutContent | Mount/unmount transitions |
| Continuous oscillation | Palm tree leaves | `animate: { rotate: [0, 2, 0] }`, `repeat: Infinity` |
| whileHover | Server racks | Only active after entrance completes (tracked by `serversAnimated` Set) |
| CSS @keyframes | Logo, decorative lines | `logoEntrance`, `textEntrance`, `linesSlide` in `style.css` |
| IntersectionObserver | DecryptedText | Triggers scramble/reveal when element enters viewport |

### What NOT to Do

- **Do not use View Transitions API as a replacement.** The animations involve per-element choreography with spring physics, staggered delays, and bidirectional state. View Transitions take flat screenshots and cross-fade them — they cannot replicate this.
- **Do not separate pages into different component trees.** Both the scene and about content must be in the same React tree for `AnimatePresence` and the `isExiting`/`isReturning` state machine to work.
- **Do not remove the `isReturning` logic.** The compressed return timings are intentional — when coming back from About, the scene re-enters faster than the initial page load to feel responsive.
- **Do not introduce `layoutId` or shared layout animations.** The current approach using inline `initial`/`animate`/`exit` props is deliberate and works well for this use case.

## File Structure

```
.
├── App.tsx                    # Main component: audio, routing state, layout, nav
├── entry-server.tsx           # SSR entry: render(url) → renderToString
├── index.tsx                  # Client entry: hydrateRoot
├── index.html                 # HTML shell: Tailwind CDN, import maps, fonts
├── prerender.js               # SSG build: renders routes to static HTML files
├── vite.config.ts             # Vite config: React plugin, aliases, asset naming
├── tsconfig.json              # TypeScript config: ES2022, bundler resolution
├── vite-env.d.ts              # Type declarations for media imports (.webm, .mp4, etc.)
├── package.json               # Dependencies and scripts
├── plan.md                    # Implementation plan for routing migration
├── agents.md                  # This file
├── assets/
│   ├── style.css              # CSS animations (logo entrance, lines, nav)
│   ├── bg.mp3                 # Background synthwave music (looped)
│   ├── ferrari-transparent-2.webm  # Ferrari video overlay (used in RetroScene)
│   └── server-trimmed.png     # Server rack image (used in RetroScene)
├── components/
│   ├── RetroScene.tsx         # ~975 lines. Full synthwave SVG scene with all animations
│   ├── AboutContent.tsx       # About page overlay with animated timeline
│   ├── Logo.tsx               # Retro logo with SVG halftone filters
│   └── DecryptedText.tsx      # Scramble/reveal text animation component
├── public/
│   └── server.png             # Copied to dist root during build
└── dist/                      # Build output (gitignored)
```

### Unused Assets

These files exist in the repo but are not imported by any component:
- `hero.jpeg`, `assets/lanyard.png`, `assets/me.png` — images
- `assets/ferrari.mp4`, `assets/ferrari-transparent-1.webm` — alt video files
- `assets/server.png`, `assets/server-angled.png`, `assets/servers.png` — alt server images
- `assets/card.glb` — 3D model
- `assets/server-angled.af` — Affinity Designer source file

### Unused Dependencies

These are declared in `package.json` but not imported anywhere:
- `@react-three/fiber`, `@react-three/drei`, `@react-three/rapier`, `three`, `meshline`

They can be removed. The 3D-related JSX type declarations in `vite-env.d.ts` (`meshLineGeometry`, `meshLineMaterial`) are also unused and can be cleaned up.

## Conventions

- **No framework beyond Vite + React.** This is intentionally lightweight. Do not introduce Next.js, Remix, Astro, or similar unless explicitly discussed.
- **Static output only.** Every build must produce a `dist/` folder of static files deployable to GitHub Pages with no server.
- **Framer Motion for all JS-driven animations.** CSS `@keyframes` are used only for the logo entrance sequence. Everything else is Framer Motion.
- **Tailwind for styling.** Utility-first, via the CDN browser build. Custom CSS is minimal and lives in `assets/style.css`.
- **Monospace typography.** The body font is `JetBrains Mono` (set via Tailwind `--font-mono` theme token). The logo uses the `Lazer84` display font loaded from cdnfonts.
- **ES modules throughout.** `"type": "module"` in `package.json`. All imports use ESM syntax.
- **Path alias:** `@/` maps to the project root (configured in both `vite.config.ts` and `tsconfig.json`).

## Audio

The site has background synthwave music (`assets/bg.mp3`). It's muted by default and toggled via a button in the nav. The audio pipeline uses the Web Audio API (`AudioContext` → `AnalyserNode`) to extract frequency data, which is passed to `RetroScene` as `frequencyData` for potential audio-reactive visuals. The audio setup is entirely client-side (no-ops during SSR).

## Quick Reference

```bash
# Development
bun install          # Install dependencies
bun run dev          # Start dev server at http://localhost:3000

# Production
bun run build        # Full build (client + prerender)
bun run preview      # Preview production build

# Build phases (run individually if needed)
bun run build:client     # Vite client build only
bun run build:prerender  # Prerender static HTML only (requires client build first)
```
