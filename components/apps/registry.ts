// MateffyOS programs and games: opened from the Start menu on every OS page,
// as floating windows without a taskbar button (components/apps/AppLayer).
//
// Three kinds:
//  - "component": our own React app, lazy-loaded as its own chunk
//  - "frame":     a self-hosted page under /apps (public/apps), in an iframe
//  - "remote":    a third-party site in an iframe. It only loads after the
//                 visitor clicks Start on a notice that names the host (the
//                 privacy policy lists these too).
import type React from "react";
import type { IconName } from "../os/pix";

export type AppProps = { active: boolean; close: () => void };

type Base = {
  id: string;
  /** title bar text */
  title: string;
  /** Start menu text */
  short: string;
  icon: IconName;
  section: "programs" | "games";
  /** preferred body size on desktop (px) */
  w: number;
  h: number;
  /** draws its own windows (e.g. Webamp): no MateffyOS window around it */
  bare?: boolean;
  /** who made it (shown in the remote notice / status line) */
  credit?: { label: string; href: string };
};

export type AppDef =
  | (Base & { kind: "component"; load: () => Promise<{ default: React.ComponentType<AppProps> }> })
  | (Base & { kind: "frame"; src: string })
  | (Base & {
      kind: "remote";
      src: string;
      host: string;
      note?: string;
      /** needs its own tab (e.g. SharedArrayBuffer, which only works in a
          cross-origin isolated top-level page): the Start menu opens the site
          in a new tab instead of a window */
      ownTab?: boolean;
      /** show only this part of the page (its own window chrome cut away),
          scaled to fit: the iframe is frameW×frameH, the visible rect x/y/w/h */
      crop?: { frameW: number; frameH: number; x: number; y: number; w: number; h: number };
    });

const wasm4 = (slug: string, title: string, short: string, icon: IconName, author: string, href: string): AppDef => ({
  id: `w4-${slug}`,
  kind: "frame",
  src: `/apps/wasm4/?cart=${slug}`,
  title: `${title} - WASM-4`,
  short,
  icon,
  section: "games",
  // WASM-4 is 160×160
  w: 480,
  h: 480,
  credit: { label: author, href },
});

export const APPS: AppDef[] = [
  {
    id: "dos",
    kind: "component",
    load: () => import("./terminal"),
    title: "MS-DOS Prompt",
    short: "MS-DOS Prompt",
    icon: "dos",
    section: "programs",
    w: 720,
    h: 440,
  },
  {
    id: "wsl",
    kind: "component",
    load: () => import("./terminal/linux"),
    title: "WSL - lukas@mateffyos",
    short: "WSL (Linux)",
    icon: "terminal",
    section: "programs",
    w: 720,
    h: 440,
  },
  {
    id: "c-ide",
    kind: "component",
    load: () => import("./c-ide"),
    title: "C IDE - xcc",
    short: "C IDE",
    icon: "code",
    section: "programs",
    w: 920,
    h: 620,
    credit: { label: "xcc by tyfkda (MIT)", href: "https://github.com/tyfkda/xcc" },
  },
  {
    id: "jsx-ide",
    kind: "component",
    load: () => import("./jsx-ide"),
    title: "JSX IDE - React Playground",
    short: "JSX IDE",
    icon: "code",
    section: "programs",
    w: 1100,
    h: 720,
  },
  {
    id: "laravel-ide",
    kind: "component",
    load: () => import("./laravel-ide"),
    title: "Laravel IDE - PHP in WebAssembly",
    short: "Laravel IDE",
    icon: "code",
    section: "programs",
    w: 1100,
    h: 720,
    credit: { label: "PHP.wasm by WordPress Playground (GPL-2.0)", href: "https://github.com/WordPress/wordpress-playground" },
  },
  {
    id: "paint",
    kind: "frame",
    // index.html spelled out: the Vite dev server doesn't serve directory indexes under public/
    src: "/apps/paint/index.html",
    title: "untitled - Paint",
    short: "Paint",
    icon: "image",
    section: "programs",
    w: 800,
    h: 600,
    credit: { label: "JS Paint by Isaiah Odhner (MIT)", href: "https://github.com/1j01/jspaint" },
  },
  {
    id: "calc",
    kind: "component",
    load: () => import("./calc"),
    title: "Calculator",
    short: "Calculator",
    icon: "calc",
    section: "programs",
    w: 262,
    h: 252,
  },
  {
    id: "winamp",
    kind: "component",
    load: () => import("./winamp"),
    bare: true,
    title: "Winamp",
    short: "Winamp",
    icon: "winamp",
    section: "programs",
    w: 275,
    h: 348,
    credit: { label: "Webamp by Jordan Eldredge (MIT)", href: "https://github.com/captbaritone/webamp" },
  },
  {
    id: "task-manager",
    kind: "component",
    load: () => import("./task-manager"),
    title: "MateffyOS Task Manager",
    short: "Task Manager",
    icon: "taskmgr",
    section: "programs",
    w: 520,
    h: 480,
  },
  {
    id: "snake",
    kind: "component",
    load: () => import("./snake"),
    title: "Snake.exe",
    short: "Snake",
    icon: "snake",
    section: "games",
    w: 480,
    h: 520,
  },
  {
    id: "chess",
    kind: "component",
    load: () => import("./chess"),
    title: "Chess",
    short: "Chess",
    icon: "knight",
    section: "games",
    w: 560,
    h: 620,
  },
  {
    id: "doom",
    kind: "frame",
    src: "/apps/doom/",
    title: "DOOM (Shareware)",
    short: "DOOM",
    icon: "joystick",
    section: "games",
    w: 640,
    h: 400,
    credit: { label: "id Software · port by C. Diekmann", href: "https://github.com/diekmann/wasm-fizzbuzz" },
  },
  wasm4("zigtris", "Zigtris", "Zigtris", "bricks", "Toby Jaffey", "https://github.com/ringtailsoftware/zigtris-wasm4"),
  wasm4("wasmstein3d", "WASMstein 3D", "WASMstein 3D", "joystick", "Jeremy Zeiber", "https://github.com/jzeiber/wasm4-wasmstein3d"),
  wasm4("pixelvszombies", "Pixel vs Zombies", "Pixel vs Zombies", "joystick", "Vitor Lorençone", "https://github.com/VitorLorencone/WASM-4-Pixel-vs-Zombies"),
  wasm4("wasm4-city", "WASM-4 City", "WASM-4 City", "building", "Jeremy Zeiber", "https://github.com/jzeiber/wasm4-city"),
  wasm4("particle-editor", "Particle Editor", "Particle Editor", "experiment", "Dominik Koperkiewicz", "https://github.com/DominikKoperkiewicz/WASM4-Particle-System"),
  wasm4("game-of-life-zig-edition", "Game of Life", "Game of Life", "experiment", "David Roman", "https://github.com/davidroman0O/wasm4-game-of-life"),
  {
    id: "pinball",
    kind: "remote",
    src: "https://pinball.alula.me/",
    host: "pinball.alula.me",
    title: "3D Pinball for Windows - Space Cadet",
    short: "3D Pinball",
    icon: "pinball",
    section: "games",
    // The page draws its own Win2000 window around a fixed 600×440 canvas,
    // centred 30 px down; show just the canvas
    crop: { frameW: 620, frameH: 480, x: 10, y: 30, w: 600, h: 440 },
    w: 600,
    h: 440,
    credit: { label: "alula (WebAssembly port)", href: "https://github.com/alula/SpaceCadetPinball" },
  },
  {
    id: "surfd",
    kind: "remote",
    src: "https://surfd.net/",
    host: "surfd.net",
    title: "Surfd",
    short: "Surfd",
    icon: "globe",
    section: "games",
    w: 900,
    h: 600,
    credit: { label: "surfd.net", href: "https://surfd.net/" },
  },
  {
    id: "skate",
    kind: "remote",
    src: "https://skate.aaddpp.lol/",
    host: "skate.aaddpp.lol",
    title: "skate. (fan game)",
    short: "skate.",
    icon: "joystick",
    section: "games",
    w: 900,
    h: 560,
    note: "Needs your own copy of the original game's files.",
    credit: { label: "skate.aaddpp.lol", href: "https://skate.aaddpp.lol/" },
  },
  {
    id: "poolsuite",
    kind: "remote",
    src: "https://poolsuite.net/",
    host: "poolsuite.net",
    title: "Poolsuite FM",
    short: "Poolsuite FM",
    icon: "sun",
    section: "programs",
    // poolsuite.net draws its own desktop around the player; at 1000×700 the
    // player sits centred from y 50 - show its body without their title bar
    crop: { frameW: 1000, frameH: 700, x: 204, y: 81, w: 594, h: 612 },
    w: 594,
    h: 612,
    credit: { label: "poolsuite.net", href: "https://poolsuite.net/" },
  },
];

export const appById = (id: string) => APPS.find((a) => a.id === id) ?? null;
