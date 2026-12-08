# Self-hosted MateffyOS apps

Standalone pages loaded in `<iframe>`s by the MateffyOS desktop. Everything is
served from this origin: no CDNs, no analytics, no third-party requests at runtime.

## `wasm4/` — WASM-4 fantasy console player

`/apps/wasm4/?cart=<slug>` loads `carts/<slug>.wasm` (slugs are whitelisted in `index.html`).
Each cart gets its own save slot in localStorage (`<slug>-disk`).

- **Runtime**: `wasm4.js` + `wasm4.css` are the "slim" web runtime from the `wasm4` npm
  package v2.7.1 (https://github.com/aduros/wasm4), ISC License, (c) Bruno Garcia.
  Patched: netplay disabled (the stock runtime contacts WebRTC signalling servers on
  wasm4.org / AWS when "COPY NETPLAY URL" is used or `?netplay=` is present).
- **Carts** — downloaded from https://wasm4.org/carts/<slug>.wasm. All are published on
  wasm4.org under **CC BY-NC-SA 4.0** (https://creativecommons.org/licenses/by-nc-sa/4.0/);
  unmodified; non-commercial use with attribution.

| Slug | Title | Author | Source | Repo license |
|---|---|---|---|---|
| `wasmstein3d` | WASMstein 3D | Jeremy Zeiber (port of WolfenduinoFX by James Howard) | https://github.com/jzeiber/wasm4-wasmstein3d | none stated |
| `pixelvszombies` | Pixel vs Zombies | Vitor Lorençone | https://github.com/VitorLorencone/WASM-4-Pixel-vs-Zombies | MIT |
| `particle-editor` | Particle Editor v1.0 | Dominik Koperkiewicz | https://github.com/DominikKoperkiewicz/WASM4-Particle-System | none stated |
| `zigtris` | Zigtris | Toby Jaffey (ringtailsoftware) | https://github.com/ringtailsoftware/zigtris-wasm4 | none stated |
| `wasm4-city` | WASM-4 City | Jeremy Zeiber (port of MicroCity by James Howard) | https://github.com/jzeiber/wasm4-city | GPL-3.0 |
| `game-of-life-zig-edition` | Game of Life: Zig Edition | David Roman | https://github.com/davidroman0O/wasm4-game-of-life | none stated |

Play pages: https://wasm4.org/play/<slug>/

## `doom/` — DOOM (shareware episode 1)

- **Engine**: `doom.wasm` is the prebuilt wasm32 port of id Software's linuxdoom-1.10 by
  Cornelius Diekmann, "WebAssembly from Scratch: From FizzBuzz to DooM":
  https://github.com/diekmann/wasm-fizzbuzz (`doom/`), downloaded from
  https://diekmann.github.io/wasm-fizzbuzz/doom/doom.wasm. The DOOM source code is
  (c) id Software, released under the GNU GPL v2 (https://github.com/id-Software/DOOM).
  Complete corresponding source: https://github.com/diekmann/wasm-fizzbuzz/tree/main/doom
  (no separate license file for the port's own glue code). No sound.
- **Game data**: the DOOM shareware IWAD (`DOOM1.WAD` v1.9, md5 f0cefca49926d00903cf57551d901abe)
  is embedded unmodified in `doom.wasm`. (c) 1993 id Software. The shareware episode may be
  freely redistributed in unmodified form, free of charge, per id Software's shareware terms.
  DOOM is a trademark of id Software / ZeniMax Media.
- `index.html` is our own page (replaces the demo's debug UI; no network access besides `doom.wasm`).

## `c-ide/` — C compiler for the C IDE

`wcc.tar.gz` is the unmodified prebuilt browser build of **xcc** by tyfkda
(https://github.com/tyfkda/xcc, MIT, see `c-ide/LICENSE-xcc.txt`): the
C-to-WebAssembly compiler `wcc` (a WASI module), its headers and its libc.
Details and provenance in `c-ide/NOTICE.txt`. Loaded only when the C IDE opens.

## `paint/` — JS Paint

A trimmed copy of **JS Paint** 1.1.0 by Isaiah Odhner (https://github.com/1j01/jspaint,
MIT, see `paint/LICENSE.txt`), commit `53be67a` (2026-04-09). Upstream is a static app
without a build step; this is its source with the network features removed (Imgur upload,
loading images from URLs via CORS proxies, Firebase multi-user sessions, Discord, update
check / news, speech recognition, YouTube easter egg, head tracker, PDF import) and a
self-only CSP. Details, the list of patches (marked `MateffyOS:` in the code) and the
bundled libraries' licences are in `paint/NOTICE.txt`.

Save downloads the file; Open uses a file picker. Drawings autosave to localStorage
(`image#<session id>`, manageable via File > Manage Storage), plus the settings keys
`jspaint theme`, `jspaint disable seasonal theme`, `jspaint width`, `jspaint height`,
`jspaint confirmed overwrite capable`. The registry loads `/apps/paint/index.html`
because the Vite dev server doesn't serve directory indexes from `public/`.

## `laravel-ide/` — PHP and Laravel for the Laravel IDE

`php.js` + `php.wasm.gz` are PHP 8.4 compiled to WebAssembly from `@php-wasm/web-8-4`
(WordPress Playground, **GPL-2.0-or-later**, source: https://github.com/WordPress/wordpress-playground).
`laravel.pack.gz` is the demo Laravel app with its `vendor/` (Laravel 13, MIT, and its
MIT/BSD/Apache dependencies). Built by `components/apps/laravel-ide/build-bundle.mjs`;
provenance and licences in `laravel-ide/NOTICE.txt`. Loaded only when the Laravel IDE opens.
