// Geometry, colours and timings of the home scene, shared by the WebGL
// renderer (SceneGL.ts), the SVG layers it rasterizes (layers.ts) and the
// animation driver (SceneCanvas.tsx). These are the exact values of the
// original SVG/HTML scene; changing any of them changes how the page looks.

export const SCENE_W = 1200;
export const SCENE_H = 900;
export const HORIZON = 630;

export const COLORS = {
  skyTop: "#d98e58",
  skyBottom: "#f2c98a",
  skyEnd: "#ffaf7b",
  sunGradientTop: "#fffaaa",
  sunGradientBottom: "#f0486c",
  mountainLight: "#6e4555",
  mountainDark: "#3a212d",
  mountainHighlight: "#9e5c70",
  gridBg: "#1e1433",
  gridLine: "#ff7ae0",
  /** behind everything (the old scene container's background) */
  paper: "#fcf5e5",
};

export const SUN = { x: SCENE_W / 2, y: HORIZON - 50, r: 180 };

/** The viewBox is drawn with preserveAspectRatio="xMidYMid slice" */
export function sliceMapping(w: number, h: number) {
  const s = Math.max(w / SCENE_W, h / SCENE_H);
  return { s, ox: (w - SCENE_W * s) / 2, oy: (h - SCENE_H * s) / 2 };
}

// ── Floor grid ──────────────────────────────────────────────────────────────

export const GRID = {
  linesH: 14,
  linesV: 55,
  baseSpeed: 0.08,
  /** one pass of a horizontal line from horizon to bottom (ms) */
  period: 1000 / 0.08,
  /** keyframes per pass (the lines were Web Animations with this many) */
  steps: 40,
};

const topGridWidth = SCENE_W;
const bottomGridWidth = SCENE_W * 15;
export const startXTop = (SCENE_W - topGridWidth) / 2;
export const startXBottom = (SCENE_W - bottomGridWidth) / 2;
export { topGridWidth, bottomGridWidth };

/** A horizontal grid line at a phase of its pass (scene y, thickness factor, opacity) */
export const gridLineAt = (phase: number) => {
  const t = Math.pow(phase % 1, 1.5);
  const perspectiveT = Math.pow(t, 2.2);
  return {
    y: HORIZON + (SCENE_H - HORIZON) * perspectiveT,
    width: 1 + perspectiveT * 2,
    opacity: 0.6 * (t < 0.1 ? t / 0.1 : 1),
  };
};

const GRID_FRAMES = Array.from({ length: GRID.steps + 1 }, (_, k) => gridLineAt(Math.min(k / GRID.steps, 0.9999)));

/**
 * Line i at ambient time t (ms): the old Web Animation's value, i.e. linear
 * interpolation between its 41 keyframes, with line i offset by i/14 of a pass.
 */
export function gridLine(i: number, t: number) {
  const local = t + (i / GRID.linesH) * GRID.period;
  const p = (((local % GRID.period) + GRID.period) % GRID.period) / GRID.period;
  const k = p * GRID.steps;
  const k0 = Math.min(GRID.steps - 1, Math.floor(k));
  const f = k - k0;
  const a = GRID_FRAMES[k0];
  const b = GRID_FRAMES[k0 + 1];
  return { y: a.y + (b.y - a.y) * f, width: a.width + (b.width - a.width) * f, opacity: a.opacity + (b.opacity - a.opacity) * f };
}

// ── Sun halo pulse ──────────────────────────────────────────────────────────

const PULSE_FRAMES = Array.from({ length: 25 }, (_, k) => Number((1 + Math.sin((k / 24) * 2 * Math.PI) * 0.05).toFixed(4)));
const PULSE_PERIOD = 1000 * Math.PI;
/** Halo scale at ambient time t (25 linear keyframes over π seconds) */
export function haloPulse(t: number) {
  const p = (((t % PULSE_PERIOD) + PULSE_PERIOD) % PULSE_PERIOD) / PULSE_PERIOD;
  const k = p * 24;
  const k0 = Math.min(23, Math.floor(k));
  return PULSE_FRAMES[k0] + (PULSE_FRAMES[k0 + 1] - PULSE_FRAMES[k0]) * (k - k0);
}

// ── Mountains ───────────────────────────────────────────────────────────────

export type MountainDef = { x: number; w: number; h: number };
export const LEFT_MOUNTAINS: MountainDef[] = [
  { x: 100, w: 200, h: 150 },
  { x: 50, w: 180, h: 100 },
  { x: 280, w: 240, h: 180 },
  { x: 180, w: 220, h: 250 },
  { x: 380, w: 200, h: 120 },
  { x: 450, w: 150, h: 80 },
];
export const RIGHT_MOUNTAINS: MountainDef[] = [
  { x: 1100, w: 220, h: 160 },
  { x: 1150, w: 180, h: 100 },
  { x: 920, w: 250, h: 190 },
  { x: 1020, w: 230, h: 280 },
  { x: 820, w: 180, h: 140 },
  { x: 750, w: 140, h: 70 },
];

// ── Palm trees ──────────────────────────────────────────────────────────────

export type PalmDef = { x: number; y: number; scale: number; flip: boolean; delay: number };
export const PALMS: PalmDef[] = [
  { x: 80, y: HORIZON, scale: 0.8, flip: false, delay: 0.3 },
  { x: 150, y: HORIZON - 10, scale: 0.6, flip: true, delay: 0.4 },
  { x: 1120, y: HORIZON, scale: 0.8, flip: true, delay: 0.3 },
  { x: 1050, y: HORIZON - 10, scale: 0.6, flip: false, delay: 0.4 },
];

/** Easing of the palms' idle sway (CSS ease-in-out over the whole 6 s cycle) */
const cubicBezier = (x1: number, y1: number, x2: number, y2: number) => {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dsx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x;
      const d = dsx(t);
      if (Math.abs(e) < 1e-7 || Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    return sy(Math.min(1, Math.max(0, t)));
  };
};
const easeInOut = cubicBezier(0.42, 0, 0.58, 1);

/** Sway angle (deg) of a palm at ambient time t; the old animation started after (delay + 1.2) s */
export function palmSway(flip: boolean, delay: number, t: number) {
  const start = (delay + 1.2) * 1000;
  if (t < start) return 0;
  const p = easeInOut(((t - start) % 6000) / 6000);
  const deg = flip ? 2 : -2;
  return p < 0.5 ? deg * (p * 2) : deg * (1 - (p - 0.5) * 2);
}

// ── Servers ─────────────────────────────────────────────────────────────────

export type ServerDef = { x: number; y: number; scale: number; delay: number; hoverOffset: number };

const makeServers = (rightOffset: number, topOffset: number, mod = 1): ServerDef[] => {
  const calcDelay = (d: number) => 5 + (2.4 - d);
  const rows: [number, number, number, number, number][] = [
    [0, 0, 0.5, 0.6, 24],
    [-133, -2, 0.38, 0.75, 20],
    [-230, -4, 0.295, 0.9, 16],
    [-306, -6, 0.225, 1.05, 12],
    [-360, -7, 0.174, 1.2, 9],
    [-405, -8, 0.133, 1.35, 6],
    [-440, -9, 0.1, 1.5, 4],
    [-466, -10, 0.075, 1.65, 2],
    [-485, -10, 0.056, 1.8, 1],
    [-499, -10, 0.0425, 1.95, 0.5],
    [-510, -10, 0.032, 2.1, 0.25],
    [-518, -10, 0.024, 2.25, 0.1],
    [-524, -10, 0.018, 2.4, 0.05],
  ];
  return rows.map(([dx, dy, scale, d, hoverOffset]) => ({
    x: rightOffset + dx * mod,
    y: topOffset + dy,
    scale,
    delay: calcDelay(d),
    hoverOffset,
  }));
};

/** Left wall (mirrored) and right wall; drawn inside foreignObjects at these scene offsets */
export const SERVERS_LEFT = makeServers(-10, 110, -1);
export const SERVERS_RIGHT = makeServers(430, 110);
export const SERVER_ORIGIN = { left: { x: -120, y: 200 }, right: { x: 600, y: 200 } };
/** The server picture and its dark backing box are both 315 × 647 CSS px */
export const SERVER_BOX = { w: 315, h: 647 };

export function serverDelay(base: number, index: number, hasAnimated: boolean, isExiting: boolean, isReturning: boolean) {
  if (isExiting) return index * 0.03;
  if (hasAnimated) return 0;
  if (isReturning) return 0.5 + (base - 5) * 0.6;
  return Math.max(0, 3.25 + (base - 5) * 0.75);
}

// ── Ferrari ─────────────────────────────────────────────────────────────────

/** The video box: an h-96 aspect-video element centred in a 1280×720 foreignObject at (90, 300) */
export const FERRARI_BOX = (() => {
  const h = 384;
  const w = (h * 16) / 9;
  return { x: 90 + (1280 - w) / 2, y: 300 + (720 - h) / 2, w, h, shiftX: -170 };
})();
/** Source video frame (the stacked file holds colour on top, alpha below) */
export const FERRARI_FRAME = { w: 1278, h: 602 };
