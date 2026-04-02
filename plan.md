# Plan: Add Real Routing with SSG Prerendering

## Goal

Convert the site from a single-page app with state-toggled views to a multi-page static site with real URLs, while preserving all existing Framer Motion animations exactly as they are. The URL should update when navigating between pages, direct visits to any page (e.g. `/about`) should serve prerendered HTML for SEO, and client-side navigation should remain smooth with the full choreographed animation sequence.

## Current Architecture

### Build System
- **Vite 6.2 + React 19 + TypeScript** (no framework)
- Two-phase build: `vite build --ssrManifest --outDir dist/client` then `node prerender.js`
- `prerender.js` uses Vite's `ssrLoadModule` to load `entry-server.tsx`, calls `renderToString(<App />)`, and injects the HTML into the client template
- Output is a single `dist/index.html` plus `dist/client/assets/` with JS/CSS/media
- Tailwind CSS v4 loaded from CDN (`@tailwindcss/browser@4`), not PostCSS
- React loaded via import map from `esm.sh` in the prerendered HTML

### Routing
- **No router library exists.** Zero routing dependencies.
- The "About" page is toggled via `useState(false)` in `App.tsx:15`:
  ```tsx
  const [showAbout, setShowAbout] = useState(false);
  ```
- Clicking "About" in the nav calls `handleAboutClick` which does `e.preventDefault(); setShowAbout(true);`
- The `showAbout` boolean is passed as `isExiting` to `<RetroScene>` and as `isVisible` to `<AboutContent>`
- The URL never changes. There is only one HTML file.

### Animation Architecture (CRITICAL — must be preserved)
The animations are the most complex part of this codebase. They are NOT simple fades. They are a choreographed, bidirectional, multi-element sequence that requires both old and new views to coexist in the same React tree.

**How it works:**

1. `App.tsx` always renders both `<RetroScene>` and `<AboutContent>` simultaneously. The `showAbout` state controls which is visually active.

2. `RetroScene.tsx` receives `isExiting` prop. When `isExiting` becomes `true`:
   - Sun sinks (y:200, blur, 1.2s)
   - Left mountains slide out (x:-150, y:100, 1s)
   - Right mountains slide out (x:150, y:100, 1s)
   - Grid floor drops down and fades (1.2s, 0.4s delay)
   - Palm trees fade and slide down (0.6s, 0.5s delay)
   - 26 server rack elements stagger-animate out with cubic easing (0-500ms stagger)
   - Ferrari video scales down and fades (0.4s)

3. `AboutContent.tsx` receives `isVisible`. Wrapped in `AnimatePresence`, it fades in with 0.5s delay (so the scene partially clears first), then content slides up from y:30 with staggered timeline entries.

4. When returning (About → Home), `RetroScene` detects the transition via a synchronous ref check (`prevIsExitingRef.current && !isExiting`). It sets `isReturning=true` and clears the `serversAnimated` Set, then replays all entrance animations with compressed timings (roughly 0.5x delays).

5. Key animation patterns used:
   - `motion.g`, `motion.div`, `motion.img`, `motion.video` with `initial`/`animate`/`exit`/`transition` props
   - Spring physics for server racks (`type: "spring"`, `stiffness: 400`, `damping: 25`)
   - Per-element staggered delays calculated from array index
   - `whileHover` for server rack hover offsets (only after entrance animation completes, tracked by `serversAnimated` Set)
   - Continuous oscillating animation for palm tree leaves (`animate: { rotate: [0, 2, 0] }`, `repeat: Infinity`)
   - `AnimatePresence` for mount/unmount of Logo and AboutContent

6. **No `layoutId`, no shared layout animations, no `variants` objects.** All animations are inline prop-based.

### File Structure
```
App.tsx              — Main component, audio logic, showAbout state, nav links
entry-server.tsx     — Exports render() using renderToString(<App />)
index.tsx            — Client entry, hydrateRoot(<App />)
index.html           — HTML shell (Tailwind CDN, import maps, fonts)
prerender.js         — Custom SSG: renders App, injects into template, writes dist/index.html
vite.config.ts       — Vite config with React plugin, path aliases, asset naming
components/
  RetroScene.tsx     — 975-line SVG scene with all animation logic (sun, mountains, grid, palms, servers, ferrari)
  AboutContent.tsx   — About overlay with timeline entries
  Logo.tsx           — Retro logo with SVG halftone filter + DecryptedText subtitle
  DecryptedText.tsx  — Scramble/reveal text animation (IntersectionObserver-based)
```

### Deployment
- Static files deployed (presumably to GitHub Pages, though no CI config exists yet)
- Must remain static — no server runtime

---

## Implementation Plan

### Step 1: Install wouter

Add `wouter` as the router. It's 1.5KB, has zero dependencies, supports SSR, and works with React 19. It provides `useLocation`, `useRoute`, `<Route>`, `<Link>`, and `<Router>` with SSR support via `ssrPath` prop.

```bash
npm install wouter
```

**Why wouter over TanStack Router:** TanStack Router is excellent but is a much heavier dependency (requires code generation, file-based routing setup, etc.) for what is currently a 2-page site. wouter gives us `pushState`-based URL updates and SSR support in 1.5KB. If the site grows to many pages, migrating to TanStack Router later is straightforward.

### Step 2: Modify App.tsx to Use Route-Based State

The key insight: **we do NOT use wouter's `<Route>` component for rendering different page components.** Instead, we derive the `showAbout` boolean from the current route. This preserves the exact animation architecture — both `<RetroScene>` and `<AboutContent>` remain mounted in the same tree, controlled by the same boolean.

Replace the state-based toggle with route-derived state:

```tsx
import { useLocation, useRoute } from "wouter";

const App: React.FC = () => {
  const [location, setLocation] = useLocation();
  const [isAbout] = useRoute("/about");
  
  // showAbout is now derived from the URL instead of useState
  const showAbout = isAbout;
  
  const handleAboutClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setLocation("/about");
  };

  const handleCloseAbout = () => {
    setLocation("/");
  };

  // ... everything else stays exactly the same
  return (
    <div className="w-full h-screen relative overflow-hidden bg-neutral-900">
      <RetroScene 
        frequencyData={frequencyData} 
        isMuted={isMuted} 
        isExiting={showAbout}   // ← same prop, now route-derived
      />
      <Logo isVisible={true} />
      <AboutContent isVisible={showAbout} onClose={handleCloseAbout} />  // ← same prop
      <nav>
        <a href="/about" onClick={handleAboutClick}>About</a>
        {/* ... */}
      </nav>
    </div>
  );
};
```

Changes to `App.tsx`:
1. Remove `const [showAbout, setShowAbout] = useState(false);`
2. Add `import { useLocation, useRoute } from "wouter";`
3. Add `const [location, setLocation] = useLocation();` and `const [isAbout] = useRoute("/about");`
4. Derive `const showAbout = isAbout;`
5. Change `handleAboutClick` to call `setLocation("/about")` instead of `setShowAbout(true)`
6. Change `handleCloseAbout` to call `setLocation("/")` instead of `setShowAbout(false)`
7. Update the "About" nav link `href` from `#about` to `/about`

**Nothing else changes.** The `<RetroScene>`, `<AboutContent>`, `<Logo>` components receive the exact same props as before. All animations are preserved because the rendering architecture is identical — we just changed where the boolean comes from.

### Step 3: Add SSR Router Wrapper

wouter needs a way to know the current path during server-side rendering. It supports this via a `ssrPath` prop on its `<Router>` component (or the `hook` option for static routing).

**`entry-server.tsx`** — pass the route being rendered:

```tsx
import React from 'react';
import { renderToString } from 'react-dom/server';
import { Router } from 'wouter';
import App from './App';

export function render(url: string = '/') {
  return renderToString(
    <Router ssrPath={url}>
      <App />
    </Router>
  );
}
```

**`index.tsx`** — client hydration, wouter auto-detects browser location:

```tsx
import React from 'react';
import { hydrateRoot } from 'react-dom/client';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

hydrateRoot(
  rootElement,
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

No changes needed to `index.tsx` — wouter automatically uses `window.location` in the browser. The `<Router>` wrapper is only needed server-side for the `ssrPath` prop. However, for consistency, you could wrap in `<Router>` on the client too. wouter works fine without it in the browser (it defaults to the browser hook).

Actually, to be safe and consistent, wrap both sides:

**`index.tsx`:**
```tsx
import { Router } from 'wouter';

hydrateRoot(
  rootElement,
  <React.StrictMode>
    <Router>
      <App />
    </Router>
  </React.StrictMode>
);
```

### Step 4: Expand prerender.js for Multiple Routes

The prerender script currently renders only `/` and writes to `dist/index.html`. Expand it to render multiple routes.

```js
const routes = [
  { path: '/', output: 'index.html' },
  { path: '/about', output: 'about/index.html' },
];

for (const route of routes) {
  const appHtml = await render(route.path);
  
  // ... same template processing as before ...
  
  const outputPath = path.resolve(distDir, route.output);
  
  // Ensure directory exists
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  fs.writeFileSync(outputPath, finalHtml);
}
```

**Important detail about asset paths:** The current prerender script rewrites asset paths from `/assets/` to `client/assets/` because the output `index.html` lives at `dist/index.html` (one level above `dist/client/assets/`). For `dist/about/index.html`, the relative path to assets would be `../client/assets/`. 

There are two approaches:
1. **Use absolute paths** — Change asset references to `/client/assets/...` (requires configuring the deployment base path, or serving from root).
2. **Compute relative paths per route** — Replace `client/assets/` with the correct relative prefix based on output depth.

The cleaner solution is to use absolute paths. Check how the site is deployed. If it's deployed at the root of a domain (e.g., `mateffy.me`), absolute paths like `/client/assets/index.js` will work. If it's deployed at a subpath (e.g., `mateffy.me/repo-name/`), you'll need a `base` in Vite config.

For now, assume root deployment and use absolute paths. Change the asset rewriting in `prerender.js`:

```js
// Instead of: template = template.replace(/src="\/assets\//g, 'src="client/assets/');
// Use absolute path:
template = template.replace(/src="\/assets\//g, 'src="/client/assets/');
// Also handle href attributes for CSS etc:
template = template.replace(/href="\/assets\//g, 'href="/client/assets/');
```

Wait — actually, review this more carefully. The current replacement `src="client/assets/` is a relative path (no leading `/`). For `dist/index.html` this works because `client/` is a sibling directory. For `dist/about/index.html`, it would look for `dist/about/client/assets/` which doesn't exist.

**Best approach:** Use absolute paths with a leading `/`:
```js
template = template.replace(/src="\/assets\//g, 'src="/client/assets/');
```

This works for all pages regardless of depth, as long as the site is served from the domain root.

### Step 5: Create 404.html for GitHub Pages SPA Fallback

GitHub Pages doesn't support server-side routing rewrites. If a user navigates to `/about` directly and `about/index.html` exists, GitHub Pages will serve it (this is handled by Step 4). But for any routes that DON'T have a prerendered file (e.g., `/contact` which doesn't exist yet), we need a fallback.

Create a `404.html` that's a copy of the root `index.html` (or a minimal shell that loads the app). GitHub Pages serves `404.html` for any path that doesn't match a file.

In `prerender.js`, after generating all pages:

```js
// Copy root index.html as 404.html for SPA fallback on GitHub Pages
fs.copyFileSync(
  path.resolve(distDir, 'index.html'),
  path.resolve(distDir, '404.html')
);
```

This ensures that even unknown routes load the app, which can then show a 404 state or redirect client-side.

### Step 6: Handle Initial State on Direct /about Visit

When a user directly visits `/about`, the prerendered HTML will show the about content (good for SEO). When React hydrates, `useRoute("/about")` will return `true`, so `showAbout` will be `true` from the start.

This means:
- `<RetroScene>` will receive `isExiting={true}` on mount → it will render in its exited state (elements hidden/offscreen). This is correct — you don't want the scene visible on the about page.
- `<AboutContent>` will receive `isVisible={true}` on mount → `AnimatePresence` will render it with its `initial` animation.
- `<Logo>` will receive `isVisible={true}` → it will play its entrance fade animation.

**This matches the desired behavior** — visiting `/about` directly shows the about content immediately (after hydration, with the entrance animations for about content), plus the logo animates in. The retro scene is hidden.

One thing to verify: `RetroScene` with `isExiting={true}` from the very first render. Currently the component initializes `prevIsExitingRef.current = isExiting` (line 83), so `prevIsExitingRef.current` will be `true`. The `justReturned` check on line 87 (`prevIsExitingRef.current && !isExiting`) will be `false` because `isExiting` is `true`. So no "return" animation fires. The elements will just be in their exited positions. This is correct.

However, check that `initial` props on `motion` elements are appropriate. For example, the sun has `initial={{ y: 150, opacity: 0, filter: "blur(20px)" }}`. When `isExiting` is `true`, `animate` will be `{ y: 200, opacity: 0, filter: "blur(20px)" }`. So it goes from invisible to invisible — fine, no visual glitch.

**For SSR/prerendering:** Framer Motion renders the `initial` state in SSR (since animations don't run server-side). When `isExiting` is true, the prerendered HTML will show elements at their `initial` positions. After hydration, Framer Motion will animate to the `animate` state. Since both `initial` and `animate` are "hidden" when `isExiting=true`, this should be seamless. But watch for any flash of content — if any element's `initial` state is visible but its `animate` state (when `isExiting=true`) is not, there could be a flash. Review each element's initial/animate states to ensure consistency.

### Step 7: Verify the About → Home Transition Still Works

When the user clicks "← back" on the about page:
1. `handleCloseAbout` calls `setLocation("/")`
2. `useRoute("/about")` returns `false`
3. `showAbout` becomes `false`
4. `<RetroScene>` receives `isExiting={false}` (was `true`)
5. The `justReturned` check fires: `prevIsExitingRef.current (true) && !isExiting (true)` → `true`
6. `isReturning` is set to `true`, `serversAnimated` is cleared
7. All scene elements replay their entrance with compressed timings
8. `<AboutContent>` receives `isVisible={false}` → `AnimatePresence` triggers exit animations

This is identical to the current behavior. No changes needed.

### Step 8: Clean Up Dead Dependencies (Optional)

The following packages in `package.json` are unused (no imports anywhere in the codebase):
- `@react-three/fiber`
- `@react-three/drei`
- `@react-three/rapier`
- `three`
- `meshline`
- `@types/three`

Removing them would shrink `node_modules` significantly and clean up `package.json`. This is optional and unrelated to routing, but worth doing.

---

## Files to Change

| File | Change |
|---|---|
| `package.json` | Add `wouter` dependency |
| `App.tsx` | Replace `useState(showAbout)` with route-derived state from `wouter` |
| `entry-server.tsx` | Accept `url` parameter, wrap `<App>` in `<Router ssrPath={url}>` |
| `index.tsx` | Optionally wrap `<App>` in `<Router>` for consistency |
| `prerender.js` | Loop over routes array, generate `index.html` + `about/index.html` + `404.html`, fix asset paths to absolute |

**Components that DO NOT change:**
- `RetroScene.tsx` — receives same `isExiting` prop, no modifications
- `AboutContent.tsx` — receives same `isVisible` and `onClose` props, no modifications  
- `Logo.tsx` — receives same `isVisible` prop, no modifications
- `DecryptedText.tsx` — no changes
- `vite.config.ts` — no changes (unless base path needs adjusting for deployment)

---

## Testing Checklist

1. **Dev server (`npm run dev`)**:
   - Visit `http://localhost:3000/` — see home page with full retro scene entrance animation
   - Click "About" in nav — URL changes to `/about`, scene exits with choreographed animation, about content fades in
   - Click "← back" — URL changes to `/`, scene re-enters with compressed timings, about content exits
   - Visit `http://localhost:3000/about` directly — see about content immediately, logo animates in, scene is hidden
   - Click "← back" from direct about visit — scene enters (first-time entrance, not "return" animation)
   - Browser back/forward buttons work and trigger the same animations

2. **Build (`npm run build`)**:
   - `dist/index.html` exists with prerendered home page content (SVG scene visible in HTML source)
   - `dist/about/index.html` exists with prerendered about page content (timeline items visible in HTML source)
   - `dist/404.html` exists (copy of index.html)
   - Asset paths in all HTML files resolve correctly

3. **Static serve test**:
   ```bash
   npx serve dist
   ```
   - Visit `/` — page loads, hydrates, animations play
   - Visit `/about` — page loads with about content, hydrates
   - Client-side navigation between pages works with animations
   - Hard refresh on `/about` serves the correct prerendered page

4. **SEO verification**:
   - View source on `/about` — should contain the about page text content in the HTML (not just an empty `<div id="root">`)
   - The `<title>` tag should ideally differ per page (stretch goal — see Future Considerations)

---

## Potential Issues and Mitigations

### Hydration Mismatch
Framer Motion renders `initial` state server-side. If the client starts with a different state (e.g., `isExiting` differs between server render and client hydration), React will warn about hydration mismatch. Ensure the prerender pass for `/about` renders with `isExiting=true` (which it will, because `useRoute("/about")` returns `true` when `ssrPath="/about"`).

### Audio Element
The `<audio>` element and Web Audio API initialization happens in `App.tsx`. This is client-only (no-ops during SSR). No changes needed, but verify `useRef` and `useEffect` behave correctly after hydration on both routes.

### wouter SSR Compatibility
wouter v3+ supports React 19 and SSR via `<Router ssrPath="...">`. Verify the installed version is v3+. The `useRoute` hook returns `[match, params]` — we only need `match` (boolean).

If wouter's `useRoute` doesn't perfectly detect the route during SSR (edge case), a fallback is to check `typeof window !== 'undefined' ? window.location.pathname : ssrPath` manually — but this shouldn't be necessary with the `<Router ssrPath>` wrapper.

### GitHub Pages Trailing Slashes
GitHub Pages serves `about/index.html` for both `/about` and `/about/`. The router should handle both. wouter matches `/about` regardless of trailing slash by default.

---

## Future Considerations

- **Per-page `<title>` and meta tags**: Currently the title is "Retro Horizon" everywhere. Add route-aware `<title>` updates (use `useEffect` to set `document.title` based on route, and set correct titles in prerendered HTML).
- **More pages**: Adding `/projects`, `/contact` etc. follows the same pattern — add the route to the routes array in `prerender.js`, derive state in `App.tsx` or add new conditional rendering.
- **Migration to TanStack Router**: If the site grows to 5+ pages with data loading needs, migrating from wouter to TanStack Router would add type-safe routing, data loaders, and better code splitting. The architecture established here (route-derived state controlling animations) would transfer directly.
- **Open Graph / social meta tags per page**: Extend the prerender script to inject different `<meta>` tags per route.
