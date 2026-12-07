// The vector parts of the home scene as standalone SVG documents, rasterized
// by the browser's own SVG renderer into textures for the WebGL scene. The
// markup is the original scene's markup (same shapes, gradients and filters),
// so a texture looks exactly like the old inline SVG layer did.

import {
  COLORS,
  GRID,
  HORIZON,
  LEFT_MOUNTAINS,
  RIGHT_MOUNTAINS,
  SCENE_H,
  SCENE_W,
  SUN,
  bottomGridWidth,
  startXBottom,
  startXTop,
  topGridWidth,
  type MountainDef,
  type PalmDef,
} from "./geometry";

/** A rectangle in scene units */
export type Rect = { x: number; y: number; w: number; h: number };

const sunDefs = `
  <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="${COLORS.sunGradientTop}"/>
    <stop offset="100%" stop-color="${COLORS.sunGradientBottom}"/>
  </linearGradient>
  <filter id="f" x="-50%" y="-50%" width="200%" height="200%">
    <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur"/>
    <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 0.9 0 0 0  0 0 0.2 0 0  0 0 0 1 0" result="coloredBlur"/>
    <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>`;

/** Sun and halo: room for the glow filter plus the animated CSS blur (up to 20 units, 3σ) */
export const SUN_RECT: Rect = { x: SUN.x - 460, y: SUN.y - 460, w: 920, h: 920 };
export const haloSvg = () =>
  `<defs>${sunDefs}</defs><circle cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r + 20}" fill="url(#g)" opacity="0.4" filter="url(#f)"/>`;
export const sunSvg = () => `<defs>${sunDefs}</defs><circle cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r}" fill="url(#g)" filter="url(#f)"/>`;

const mountains = (defs: MountainDef[]) =>
  defs
    .map((d) => {
      const peakY = HORIZON - d.h;
      const l = d.x - d.w / 2;
      const r = d.x + d.w / 2;
      return `<g><path d="M ${l} ${HORIZON} L ${d.x} ${peakY} L ${d.x} ${HORIZON} Z" fill="${COLORS.mountainDark}"/><path d="M ${d.x} ${HORIZON} L ${d.x} ${peakY} L ${r} ${HORIZON} Z" fill="${COLORS.mountainLight}"/><path d="M ${d.x} ${HORIZON} L ${d.x} ${peakY}" stroke="${COLORS.mountainHighlight}" stroke-width="1" opacity="0.3"/></g>`;
    })
    .join("");

const boundsOf = (defs: MountainDef[]): Rect => {
  const x0 = Math.min(...defs.map((d) => d.x - d.w / 2)) - 4;
  const x1 = Math.max(...defs.map((d) => d.x + d.w / 2)) + 4;
  const y0 = Math.min(...defs.map((d) => HORIZON - d.h)) - 4;
  return { x: x0, y: y0, w: x1 - x0, h: HORIZON + 4 - y0 };
};
export const MOUNTAINS_LEFT_RECT = boundsOf(LEFT_MOUNTAINS);
export const MOUNTAINS_RIGHT_RECT = boundsOf(RIGHT_MOUNTAINS);
export const mountainsLeftSvg = () => mountains(LEFT_MOUNTAINS);
export const mountainsRightSvg = () => mountains(RIGHT_MOUNTAINS);

/** Floor: dark ground plus the glowing lines that run into the vanishing point */
export const FLOOR_RECT: Rect = { x: 0, y: HORIZON, w: SCENE_W, h: SCENE_H - HORIZON };
export const floorSvg = () => {
  let lines = "";
  for (let i = 0; i <= GRID.linesV; i++) {
    const t = i / GRID.linesV;
    lines += `<line x1="${startXTop + topGridWidth * t}" y1="${HORIZON}" x2="${startXBottom + bottomGridWidth * t}" y2="${SCENE_H}" stroke="${COLORS.gridLine}" stroke-width="2" stroke-opacity="0.5"/>`;
  }
  return `<defs>
    <filter id="gg"><feGaussianBlur stdDeviation="2" result="coloredBlur"/><feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <clipPath id="c"><rect x="0" y="${HORIZON}" width="${SCENE_W}" height="${SCENE_H - HORIZON}"/></clipPath>
  </defs><g clip-path="url(#c)"><rect x="0" y="${HORIZON}" width="${SCENE_W}" height="${SCENE_H - HORIZON}" fill="${COLORS.gridBg}"/><g filter="url(#gg)">${lines}</g></g>`;
};

/** One palm tree (trunk + leaves), in scene coordinates */
export const palmSvg = (p: PalmDef) => {
  const sx = p.flip ? -p.scale : p.scale;
  return `<g transform="translate(${p.x}, ${p.y}) scale(${sx}, ${p.scale})"><path d="M0,0 Q-5,-60 -15,-120 L-10,-120 Q0,-60 5,0 Z" fill="#4a3728"/><g transform="translate(-12, -120)"><path d="M0,0 Q-40,-20 -50,-50 Q-30,-30 0,-5 Z" fill="#2d5a3d"/><path d="M0,0 Q-30,-40 -35,-70 Q-20,-45 0,-5 Z" fill="#3d7a4d"/><path d="M0,0 Q0,-50 5,-80 Q5,-50 0,-5 Z" fill="#2d5a3d"/><path d="M0,0 Q30,-40 45,-65 Q25,-45 0,-5 Z" fill="#3d7a4d"/><path d="M0,0 Q45,-20 55,-45 Q35,-30 0,-5 Z" fill="#2d5a3d"/><path d="M0,0 Q25,-10 40,-25 Q22,-15 0,-5 Z" fill="#4a8a5d"/><path d="M0,0 Q-20,-10 -35,-25 Q-18,-15 0,-5 Z" fill="#4a8a5d"/></g></g>`;
};
/** Generous box around a palm (local extents x −62…55, y −200…0 before its scale) */
export const palmRect = (p: PalmDef): Rect => {
  const s = p.scale;
  const xs = [-62 * s, 55 * s].map((v) => (p.flip ? -v : v));
  const x0 = p.x + Math.min(...xs) - 6;
  const x1 = p.x + Math.max(...xs) + 6;
  return { x: x0, y: p.y - 205 * s - 6, w: x1 - x0, h: 205 * s + 12 };
};

/**
 * The fill-box of each palm group as the browser computes it: framer-motion
 * rotates the palms' entrance group around `transformOrigin` measured from
 * this box's corner (transform-box: fill-box), so it has to be the browser's
 * own tight geometry box.
 */
export function palmFillBox(p: PalmDef): Rect {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.position = "absolute";
  svg.innerHTML = `<g>${palmSvg(p)}</g>`;
  document.body.appendChild(svg);
  const b = (svg.firstElementChild as SVGGElement).getBBox();
  svg.remove();
  return { x: b.x, y: b.y, w: b.width, h: b.height };
}

/**
 * Rasterize SVG content (scene coordinates) covering `rect` at `k` device
 * pixels per scene unit. Returns a canvas ready for texImage2D, and the scene
 * rect it actually covers (snapped to whole pixels).
 */
export async function rasterize(content: string, rect: Rect, k: number, label = "layer"): Promise<{ canvas: HTMLCanvasElement; rect: Rect }> {
  const pw = Math.max(1, Math.ceil(rect.w * k));
  const ph = Math.max(1, Math.ceil(rect.h * k));
  const r = { x: rect.x, y: rect.y, w: pw / k, h: ph / k };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}" viewBox="${r.x} ${r.y} ${r.w} ${r.h}" preserveAspectRatio="none">${content}</svg>`;
  const img = new Image();
  img.decoding = "async";
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await img.decode();
  const t0 = performance.now();
  const canvas = document.createElement("canvas");
  canvas.width = pw;
  canvas.height = ph;
  canvas.getContext("2d")!.drawImage(img, 0, 0, pw, ph);
  performance.measure(`scene:raster:${label} ${pw}x${ph}`, { start: t0 });
  return { canvas, rect: r };
}

/** The dark box behind each server picture (315×647 with a 4 px black border top, bottom, left) */
export function serverBackingCanvas(scale = 2) {
  const c = document.createElement("canvas");
  c.width = 315 * scale;
  c.height = 647 * scale;
  const ctx = c.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 315, 647);
  ctx.fillStyle = "#191510";
  ctx.fillRect(4, 4, 311, 639);
  return c;
}

/** CRT bulge map (R = x, G = y sample offsets), identical to Crt.tsx's */
export function bulgeMapData(size = 256, strength = 0.42) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1)) * 2 - 1;
      const ny = (y / (size - 1)) * 2 - 1;
      const r2 = nx * nx + ny * ny;
      const dx = -nx * r2 * strength;
      const dy = -ny * r2 * strength;
      const i = (y * size + x) * 4;
      data[i] = Math.round(Math.max(0, Math.min(1, 0.5 + dx / 2)) * 255);
      data[i + 1] = Math.round(Math.max(0, Math.min(1, 0.5 + dy / 2)) * 255);
      data[i + 2] = 128;
      data[i + 3] = 255;
    }
  }
  return { data, size };
}
