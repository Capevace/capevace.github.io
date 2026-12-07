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

### Tailwind CSS (build time)

Tailwind v4 is compiled at build time by `@tailwindcss/vite` from `tailwind.css` (imported first in `index.tsx`; theme tokens in its `@theme` block). It used to be the `@tailwindcss/browser` CDN script, which was 280 KB of render-blocking JavaScript generating CSS at runtime. Classes built from strings at runtime aren't seen by the build: write class names out in full.

### Fonts

All fonts are served from the site (`assets/fonts.css` + `assets/fonts/`): JetBrains Mono, Mrs Saint Delafield, Press Start 2P and Instrument Serif (Fontsource files, latin + latin-ext) and the Lazer84 logo font. **Never load fonts or other assets from Google Fonts or other CDNs**: that sends every visitor's IP address to a third party (GDPR).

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

### Text mode (Markdown twins and discovery files)

`components/textmode.ts` (called at the end of `prerender.js`) writes a Markdown twin of every route (`/index.md` + `/index.html.md`, `/about.md`, `/projects.md`, `/research.md`, `/contact.md`, `/privacy.md`) plus `llms.txt`, `llms-full.txt`, `humans.txt`, `robots.txt` and `.well-known/security.txt` (Expires = build date + 1 year). Everything comes from the page data (`aboutData`, `data/projects.ts`, `researchData`, `CONTACTS` in ContactOS, `ROUTE_META`); the privacy policy and imprint are converted from the server-rendered `/privacy` HTML, so editing `PrivacyOS.tsx` updates `/privacy.md` too. A new route needs an entry in `TEXT_PAGES` and a body function there. `seo.ts` adds `<link rel="alternate" type="text/markdown">` to every page. `.well-known/` is a dotfolder: `upload-pages-artifact@v3` keeps it, v4+ needs `include-hidden-files: true`.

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

**Key architectural decision:** The router does NOT render different component trees for different routes. Instead, all components (`RetroScene`, `Desktop`, `Logo`) are always mounted. The current route determines a boolean (`showAbout`) that controls which components are visually active via animations. This is essential for the animation architecture — see the Animations section below.

Routes:
- `/` — Home page (retro scene visible, about content hidden)
- `/about` — About page (retro scene in exited state, about content visible)

Navigation between routes triggers the choreographed animation sequence. Direct visits to any route serve prerendered HTML with the correct content.

## Animations — READ THIS CAREFULLY

The animations are the most complex and important part of this codebase. They are the defining feature of the site. **Do not simplify, remove, or break them.**

### Architecture

All animation logic lives in these files:
- `components/RetroScene.tsx` (~975 lines) — The entire synthwave SVG scene with per-element entrance, exit, and return animations
- `components/os/` — the MateffyOS desktop for /about, /projects, /research and /contact (see "MateffyOS desktop" below)
- `components/transition/timeline.ts` — the shared timeline (`TL`) every route transition uses
- `components/Logo.tsx` — Logo with fade animation, wraps `DecryptedText`
- `components/DecryptedText.tsx` — Character-by-character scramble/reveal text effect
- `assets/style.css` — CSS keyframe animations for logo entrance and decorative lines

### How Page Transitions Work

Both `<RetroScene>` and `<Desktop>` (MateffyOS: /about, /projects, /research, /contact) are **always mounted** in `App.tsx`. A boolean prop controls their visual state:

1. **Home → About:** `showAbout` becomes `true`
   - `RetroScene` receives `isExiting={true}` → every element animates out (sun sinks, mountains slide, servers stagger-exit, etc.)
   - `Desktop` receives `route="about"` → after `TL.DESKTOP_BOOT` the taskbar slides up and the windows pop out of it

2. **About → Home:** `showAbout` becomes `false`
   - `RetroScene` detects the transition via `prevIsExitingRef` and sets `isReturning=true` → all elements replay entrance animations with compressed timings (~0.5x delays)
   - The `serversAnimated` Set is cleared so server rack entrance animations replay
   - `Desktop` receives `route={null}` → windows minimize and the taskbar drops away, then it goes inert

3. **Direct visit to /about:** `showAbout` is `true` from the start
   - `RetroScene` renders with `isExiting={true}` from mount → elements are in exited (hidden) positions, no animation plays
   - `Desktop` boots: the prerendered windows wait (`data-phase="boot"`), then pop out of the taskbar
   - Logo entrance animation plays normally

### Animation Patterns Used

| Pattern | Where | Details |
|---|---|---|
| Spring physics | Server racks | `type: "spring"`, `stiffness: 400`, `damping: 25` |
| Staggered delays | Servers, timeline entries | Per-element delay calculated from array index |
| Bidirectional state | RetroScene | Three modes: entrance (slow), exit, return (compressed) |
| AnimatePresence | Logo, Hero | Mount/unmount transitions |
| Continuous idle motion | Grid lines, sun halo, palm sway | Web Animations stepped by `components/ambientClock.ts` at 30fps (see Performance) |
| whileHover | Server racks | Only active after entrance completes (tracked by `serversAnimated` Set) |
| CSS @keyframes | Logo, decorative lines | `logoEntrance`, `textEntrance`, `linesSlide` in `style.css` |
| IntersectionObserver | DecryptedText | Triggers scramble/reveal when element enters viewport |

### What NOT to Do

- **Do not use View Transitions API as a replacement.** The animations involve per-element choreography with spring physics, staggered delays, and bidirectional state. View Transitions take flat screenshots and cross-fade them — they cannot replicate this.
- **Do not separate pages into different component trees.** Both the scene and about content must be in the same React tree for `AnimatePresence` and the `isExiting`/`isReturning` state machine to work.
- **Do not remove the `isReturning` logic.** The compressed return timings are intentional — when coming back from About, the scene re-enters faster than the initial page load to feel responsive.
- **Do not introduce `layoutId` or shared layout animations.** The current approach using inline `initial`/`animate`/`exit` props is deliberate and works well for this use case.

## MateffyOS desktop (/about, /projects, /research, /contact)

All four pages are one persistent desktop (`components/os/Desktop.tsx`), rendered by App as `<Desktop route="about"|"projects"|"research"|"contact"|null>`. The pixel wallpaper (`ProjectsBackdrop`, always mounted, opacity only), the scroller, the taskbar and the start menu stay put; pages are only **window sets**:

- `components/projects/RetroOS.tsx` → `useProjectsPage()`: featured project windows (loose 3-col absolute layout with measured heights) + the "All Projects" explorer. Taskbar: one button per project category with an upward menu of its projects (featured → open/restore its window, others → explorer with that project selected).
- `components/about/AboutOS.tsx` → `useAboutPage()`: About Me.txt, portrait, System Properties, history.log, Side Quests, New Message. Taskbar groups: Lukas / lukas.log / Side Quests / Contact, whose menus jump to a tab, log entry or theme (via `mgr.send(windowId, msg)` + `useWindowMessages`).
- `components/research/ResearchOS.tsx` → `useResearchPage()`: everything published on mateffy.org (`researchData.ts`, sourced from the mateffy.org repo + live site): the Library explorer (by type/topic, summary pane, a real link per article), a Reader (opening lines + contents, then "continue on mateffy.org"), the thesis as a green-bar dot-matrix printout, and a Lab Notebook about Mátéffy Software Research. Taskbar: Library / Reader / Thesis / Lab Notebook.
- `components/contact/ContactOS.tsx` → `useContactPage()`: a mail client (mailto hand-off behind a one-shot "Sending…" dialog), an Address Book of the real channels, a business card that flips to its vCard (downloadable `.vcf`, a `data:` link) and a Dial-Up Networking gag. Taskbar: Mail / Address Book / Business Card / Dial-Up. `components/os/parts.tsx` has the shared window-in-slot wrapper; the `pg-*` layout classes live in `components/research/research.css`.
- A `PageDef` lists windows (id, title, icon, **group** = the taskbar button it minimizes into), groups, initial z-order, tray content and the memoized content element.

`components/os/wm.tsx` holds the window manager: React state (z-order, active, minimized set, drag offsets) lives in Desktop; the imperative `Manager` keeps DOM refs and runs all window motion (`components/os/anim.ts`): WAAPI transform/opacity only, so it runs on the compositor. `OSWindow` (`Window.tsx`) is the shared chrome. Rules:

- Minimized windows stay mounted (state survives), `visibility: hidden` + `inert`, and keep their place on desktop widths (nothing reflows); they collapse on small screens.
- Minimize = window shrinks into its group button; restore/open = scroll to its slot, then spring out of the button (`linear()` spring easing).
- Page switch: outgoing windows minimize into their buttons (staggered) → old taskbar buttons fade → new buttons slide in and the incoming windows pop out of them. Pages stay mounted once visited (the others are pre-mounted one by one while idle) in a hidden staging layer, so a switch is just a layer swap.
- Components that only call actions use `useMgr()`; only chrome/taskbar subscribe to `useWM()` state. Keep page content elements memoized, or every focus change re-renders all windows.
- Use `data-*` attributes rather than class toggles for transition state.

All cross-component timing (scene exit, logo, wallpaper fade, hero, taskbar, window pops) is in `components/transition/timeline.ts` (`TL`); `components/transition/stage.tsx` provides the current/previous stage. Don't add ad-hoc delays elsewhere.

## Performance — the home page must stay smooth on phones

Requirement: the home page runs at the display's frame rate on phones (Safari included) through the intro, while idle and when leaving for MateffyOS. Check every change that touches the home page, the scene, the logo or what loads at startup with the performance budgets (see Tests).

How the home scene works (`components/scene/`):

- The landscape is drawn with **WebGL2** (`SceneGL.ts`): sky, sun + halo, mountains, floor, moving grid lines, palms, server walls and the Ferrari, then one full-screen pass for the CRT bulge (displacement map, colour fringes, saturate). The vector layers are the original SVG markup (`layers.ts`) rasterized once by the browser into textures; resizes re-rasterize.
- **Animation timing comes from framer-motion** (`SceneCanvas.tsx`): plain motion values animated with exactly the transitions the old `motion.*` components had. A value animates when its target changes, with the transition in effect at that moment (like framer components). Idle motion (grid, sun pulse, palm sway) is a function of absolute page time.
- The render loop skips frames where nothing changed, caps at 60 fps, and drops to 1× resolution / 30 fps when WebGL runs in software (no GPU).
- The Ferrari is `assets/ferrari-stacked.mp4`: H.264 with colour on top and alpha below (Safari can't play transparent WebM), BT.709, decoded and filtered in the shader.
- The Macintosh is real HTML (its screen is a working mini OS), positioned with one CSS transform in scene units; no SVG `foreignObject` (Safari mis-places animated HTML inside it). The film grain is a tiled image above it.
- Browsers without WebGL2 get the original SVG scene (`components/RetroSceneDom.tsx`, lazy chunk).

Rules:

- **No full-screen SVG/CSS `url()` filters over anything that moves.** Browsers re-run them on the CPU every frame (that was 7 fps on iPhones). Put effects in the WebGL pass or on small static elements.
- **Never re-render React per frame**; per-frame values go to the renderer or the DOM directly.
- **Nothing third-party may block the boot**: no `defer`/blocking scripts from other origins. Analytics loads lazily (`components/analytics.ts`).
- Heavy JS work at startup goes into idle callbacks, in slices under 50 ms (see `PixelCanvas`).
- Media: no preloading of the music; images as WebP; video as small as it can be without visible change.

## Tests

- `npm test` — end-to-end tests (`tests/e2e`) against the production build in Chrome, Android (Pixel 7), desktop Safari and iPhone (WebKit). **Run it locally before every push.** CI runs it too (4 shards, beside the deploy), but a red CI run does not stop the deploy, so a broken test only shows up there after the site is already live.
- `npm run test:visual` — the home scene at six sizes against golden screenshots (`tests/visual`). Goldens are per OS (macOS here); `tests/visual/reference/` rebuilds them from an old build of the original scene.
- `npm run test:perf` — **performance budgets** (`tests/perf`, budgets in `tests/perf/README.md`): frame rate through the intro / idle / the transition to MateffyOS, main-thread time, blocking time while loading, and bytes downloaded, on a throttled phone, a desktop and WebKit.
  - **Local only, needs a GPU (run it on a Mac).** Chromium is launched on Metal like a real browser; on a machine without a GPU it would draw WebGL on the CPU and the numbers would mean nothing (the suite refuses to run then). GitHub's hosted runners have no GPU, so this is not part of CI.
  - **Run it before committing anything that can affect performance** (home page, scene, logo, startup JS, new dependencies, assets) and keep it green. `PERF_BASE_URL=http://localhost:4180 npm run test:perf` measures another server, e.g. an older build, for comparison.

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
│   ├── os/                    # MateffyOS desktop shell + window manager (/about, /projects)
│   ├── transition/            # route stage context + shared transition timeline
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
- **Tailwind for styling.** Utility-first, compiled at build time. Custom CSS lives in `assets/style.css` and per-area CSS files.
- **Monospace typography.** The body font is `JetBrains Mono` (set via Tailwind `--font-mono` theme token). The logo uses the `Lazer84` display font. All fonts are self-hosted (see Fonts).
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
