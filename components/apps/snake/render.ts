// Snake.exe canvas renderer. Draws in device pixels with an integer cell size
// so every edge lands on a pixel boundary (crisp at any DPR).
import type { Cell, Dir, Game } from "./engine";

export const COLORS = {
  bg: "#1e1433",
  bg2: "#241940",
  grid: "#2b1d4a",
  pink: "#d4418e",
  orange: "#ffb02e",
  yellow: "#ffd36b",
  green: "#3a952c",
  greenHi: "#55ad36",
  ink: "#120b22",
  white: "#fffaf3",
  red: "#f0486c",
};

// 8×8 sprites, '.' = transparent
const SPRITES: Record<string, { art: string[]; pal: Record<string, string> }> = {
  cherry: {
    art: [
      "....gg..",
      "...g.g..",
      "..g...g.",
      ".rr..rr.",
      "rpwr.pwr",
      "rppr.ppr",
      "rrrr.rrr",
      ".rr...r.",
    ],
    pal: { g: COLORS.greenHi, r: COLORS.pink, p: "#ff7ae0", w: COLORS.white },
  },
  star: {
    art: [
      "...yy...",
      "...yy...",
      "yyywyyyy",
      ".yywyyy.",
      "..yyyy..",
      ".yyooyy.",
      ".yo..oy.",
      "o......o",
    ],
    pal: { y: COLORS.yellow, o: COLORS.orange, w: COLORS.white },
  },
};

function sprite(ctx: CanvasRenderingContext2D, name: keyof typeof SPRITES, cx: number, cy: number, cell: number) {
  const { art, pal } = SPRITES[name];
  const p = Math.max(1, Math.floor(cell / 8));
  const off = Math.floor((cell - p * 8) / 2);
  for (let y = 0; y < 8; y++) {
    const row = art[y];
    for (let x = 0; x < 8; x++) {
      const c = pal[row[x]];
      if (!c) continue;
      ctx.fillStyle = c;
      ctx.fillRect(cx + off + x * p, cy + off + y * p, p, p);
    }
  }
}

/** Blend pink → orange along the body */
function bodyColor(i: number, n: number) {
  const t = n <= 1 ? 0 : i / (n - 1);
  const a = [0xd4, 0x41, 0x8e];
  const b = [0xff, 0xb0, 0x2e];
  // quantize to a few steps: banding reads as pixel art
  const q = Math.round(t * 5) / 5;
  const c = a.map((v, k) => Math.round(v + (b[k] - v) * q));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

const dirOf = (a: Cell, b: Cell): Dir =>
  b.x > a.x ? "right" : b.x < a.x ? "left" : b.y > a.y ? "down" : "up";

export function draw(ctx: CanvasRenderingContext2D, g: Game, cell: number, opts: { blink: boolean }) {
  const W = g.cols * cell;
  const H = g.rows * cell;
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, W, H);
  // checkerboard floor
  ctx.fillStyle = COLORS.bg2;
  for (let y = 0; y < g.rows; y++)
    for (let x = (y & 1); x < g.cols; x += 2) ctx.fillRect(x * cell, y * cell, cell, cell);

  // food + bonus
  sprite(ctx, "cherry", g.food.x * cell, g.food.y * cell, cell);
  if (g.bonus && !(opts.blink && g.bonus.ttl < 12 && g.bonus.ttl % 2 === 0))
    sprite(ctx, "star", g.bonus.x * cell, g.bonus.y * cell, cell);

  // body: inset squares joined toward the previous segment
  const inset = Math.max(1, Math.floor(cell / 8));
  const n = g.snake.length;
  for (let i = n - 1; i >= 0; i--) {
    const c = g.snake[i];
    const x = c.x * cell;
    const y = c.y * cell;
    ctx.fillStyle = i === 0 ? COLORS.yellow : bodyColor(i, n);
    ctx.fillRect(x + inset, y + inset, cell - 2 * inset, cell - 2 * inset);
    if (i > 0) {
      // bridge to the segment ahead
      const d = dirOf(c, g.snake[i - 1]);
      if (d === "right") ctx.fillRect(x + cell - inset, y + inset, inset * 2, cell - 2 * inset);
      if (d === "left") ctx.fillRect(x - inset, y + inset, inset * 2, cell - 2 * inset);
      if (d === "down") ctx.fillRect(x + inset, y + cell - inset, cell - 2 * inset, inset * 2);
      if (d === "up") ctx.fillRect(x + inset, y - inset, cell - 2 * inset, inset * 2);
    }
  }
  drawEyes(ctx, g, cell, inset);
}

function drawEyes(ctx: CanvasRenderingContext2D, g: Game, cell: number, inset: number) {
  const h = g.snake[0];
  const x = h.x * cell;
  const y = h.y * cell;
  const e = Math.max(1, Math.floor(cell / 6));
  const near = inset + e;
  const far = cell - inset - 2 * e;
  const front = g.dir === "right" || g.dir === "down" ? cell - inset - 2 * e : inset + e;
  const eyes: [number, number][] =
    g.dir === "left" || g.dir === "right"
      ? [
          [front, near],
          [front, far],
        ]
      : [
          [near, front],
          [far, front],
        ];
  const dead = g.status === "over";
  for (const [ex, ey] of eyes) {
    ctx.fillStyle = dead ? COLORS.red : COLORS.ink;
    ctx.fillRect(x + ex, y + ey, e, e);
  }
  // tongue flick on even ticks while alive
  if (!dead && g.tick % 4 < 2 && cell >= 12) {
    const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[g.dir];
    const t = Math.max(1, Math.floor(cell / 10));
    const mx = x + cell / 2 - t / 2 + v[0] * (cell / 2);
    const my = y + cell / 2 - t / 2 + v[1] * (cell / 2);
    ctx.fillStyle = COLORS.red;
    ctx.fillRect(Math.round(mx), Math.round(my), t + (v[0] ? t : 0), t + (v[1] ? t : 0));
  }
}
