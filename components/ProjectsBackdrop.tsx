import React, { useEffect, useRef } from "react";
import { TL } from "./transition/timeline";
import { useStage } from "./transition/stage";

// Backdrop for /projects: an 80s pixel-art take on the classic "green hill
// under a blue sky" desktop wallpaper. Drawn once into a low-res canvas
// (ordered dithering, chunky clouds, banded hill shading) and scaled up with
// crisp pixels, so it costs nothing after the first paint. A static scanline
// overlay adds the CRT feel. It crossfades in over the sunset scene.

const W = 320;
const H = 180;

// 4×4 Bayer matrix for ordered dithering
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
].map((row) => row.map((v) => (v + 0.5) / 16));

const SKY = ["#0e1d5c", "#16307f", "#1f47a3", "#2c62c2", "#447fd8", "#6a9fe6", "#97c0f0", "#c3dcf6"];
const HILL = ["#0b3410", "#124a16", "#1b601c", "#287a23", "#3a952c", "#55ad36", "#78c642", "#a1dc55"];
const FAR_HILL = ["#2b5f55", "#357067", "#418377", "#5a9a88"];
const CLOUD = ["#7fa6da", "#a8c6ec", "#d3e5f8", "#ffffff"];

/** Pick a palette entry for v ∈ [0,1] with ordered dithering between steps */
const dither = (pal: string[], v: number, x: number, y: number) => {
  const f = Math.max(0, Math.min(1, v)) * (pal.length - 1);
  const i = Math.floor(f);
  return pal[Math.min(pal.length - 1, i + (f - i > BAYER[y & 3][x & 3] ? 1 : 0))];
};

const noise = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

// Hill outlines (top y for each x)
const mainHill = (x: number) => 112 - 46 * Math.exp(-(((x - 105) / 150) ** 2)) + 3 * Math.sin(x / 23);
const farHill = (x: number) => 122 - 34 * Math.exp(-(((x - 270) / 95) ** 2));

// Clouds as clusters of circles (cx, cy, r) in canvas pixels
const CLOUDS: [number, number, number][][] = [
  // kept clear of the logo (top left) and the nav (top right)
  [[104, 50, 9], [116, 45, 12], [130, 48, 10], [142, 52, 7], [96, 54, 6]],
  [[198, 40, 7], [209, 36, 10], [222, 39, 8], [232, 43, 5]],
  [[268, 66, 6], [278, 62, 8], [289, 65, 6]],
  [[30, 78, 5], [39, 75, 7], [48, 78, 5]],
];

/**
 * The picture's pixels, computed once and shared by every canvas showing it
 * (the /projects wallpaper and the little Macintosh's screen). Writing
 * ImageData directly instead of 57,600 one-pixel fillRects is the same
 * picture (opaque palette colours on whole pixels) for a fraction of the work.
 */
let PIXELS: ImageData | null = null;
const rgb = new Map<string, [number, number, number]>();
const toRgb = (c: string) => {
  let v = rgb.get(c);
  if (!v) rgb.set(c, (v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number]));
  return v;
};
const cloudTops = () => CLOUDS.map((cloud) => Math.min(...cloud.map(([, cy, r]) => cy - r)));

function draw(ctx: CanvasRenderingContext2D) {
  if (!PIXELS) {
    const img = new ImageData(W, H);
    renderRows(img, 0, H);
    PIXELS = img;
  }
  ctx.putImageData(PIXELS, 0, 0);
}

/** The same picture, computed a few rows at a time between other work (no long task) */
let pending: Promise<ImageData> | null = null;
function pixelsAsync(): Promise<ImageData> {
  if (PIXELS) return Promise.resolve(PIXELS);
  return (pending ??= new Promise((resolve) => {
    const img = new ImageData(W, H);
    let y = 0;
    const step = () => {
      if (PIXELS) return resolve(PIXELS);
      const t0 = performance.now();
      while (y < H && performance.now() - t0 < 8) {
        renderRows(img, y, y + 6);
        y += 6;
      }
      if (y < H) setTimeout(step, 0);
      else resolve((PIXELS = img));
    };
    step();
  }));
}

function renderRows(img: ImageData, fromY: number, toY: number) {
  const data = img.data;
  const tops = cloudTops();
  const px = (x: number, y: number, c: string) => {
    const [r, g, b] = toRgb(c);
    const i = (y * W + x) * 4;
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = 255;
  };

  for (let y = fromY; y < Math.min(H, toY); y++) {
    for (let x = 0; x < W; x++) {
      // Sky: vertical gradient, lighter toward the horizon
      let c = dither(SKY, Math.pow(y / 125, 1.2), x, y);

      // Clouds: inside any circle of a cluster; shaded darker at the bottom
      for (let ci = 0; ci < CLOUDS.length; ci++) {
        const cloud = CLOUDS[ci];
        let best = Infinity;
        let lowest = 0;
        for (const [cx, cy, r] of cloud) {
          const d = Math.hypot(x - cx, (y - cy) * 1.25) / r;
          if (d < best) best = d;
          lowest = Math.max(lowest, cy + r * 0.8);
        }
        if (best < 1) {
          const top = tops[ci];
          const v = 1 - (y - top) / (lowest - top + 1) + 0.25 - best * 0.15;
          c = dither(CLOUD, v, x, y);
        }
      }

      // Far hill, slightly blue from the haze
      const fy = farHill(x);
      if (y >= fy) {
        const d = (y - fy) / (H - fy);
        c = dither(FAR_HILL, 0.85 - d * 0.9, x, y);
      }

      // Main hill: lit from the upper left, darker with depth, grass speckle
      const my = mainHill(x);
      if (y >= my) {
        const slope = (mainHill(x + 1) - mainHill(x - 1)) / 2; // negative = rising
        const depth = (y - my) / (H - my);
        const rim = y - my < 2 ? 0.12 : 0; // bright crest line
        const v = 0.78 - depth * 0.75 - slope * 0.9 + rim + (noise(x, y) - 0.5) * 0.12;
        c = dither(HILL, v, x, y);
      }

      px(x, y, c);
    }
  }
}

/**
 * The desktop wallpaper. Mounted once for the lifetime of the app and drawn
 * once (its canvas is never remounted); only its opacity changes, through a
 * CSS transition on a layer that stays composited all the time, so the end of
 * a fade never switches layers or repaints (that caused a one-frame flash of
 * the scene underneath). Timing comes from the shared timeline.
 */
export const ProjectsBackdrop: React.FC<{ visible: boolean }> = ({ visible }) => {
  const { initial } = useStage();
  const t = visible ? TL.BACKDROP_IN : TL.BACKDROP_OUT;
  return (
    <div
      aria-hidden
      className="absolute inset-0 pointer-events-none"
      style={{
        opacity: visible ? 1 : 0,
        willChange: "opacity",
        transform: "translateZ(0)",
        transition: initial ? "none" : `opacity ${t.duration}ms ease-in-out ${t.delay}ms`,
      }}
    >
      <PixelCanvas eager={visible} />
      {/* CRT scanlines, static */}
      <div
        className="absolute inset-0"
        style={{
          background: "repeating-linear-gradient(180deg, rgba(0,0,0,0.07) 0 1px, transparent 1px 3px)",
        }}
      />
    </div>
  );
};

/** The static pixel-art scene on its own (canvas, scaled to cover its box) */
export const PixelCanvas: React.FC<{ eager?: boolean }> = ({ eager = true }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  // Drawn once. When the wallpaper starts hidden (home page), draw it while
  // the browser is idle so it's ready long before the first fade-in.
  useEffect(() => {
    const go = () => {
      const ctx = ref.current?.getContext("2d");
      if (ctx) draw(ctx);
    };
    if (eager) return go();
    // computed in small slices, then drawn
    const later = () =>
      void pixelsAsync().then((p) => {
        const ctx = ref.current?.getContext("2d");
        if (ctx) ctx.putImageData(p, 0, 0);
      });
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(later, { timeout: 1500 });
    else setTimeout(later, 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <canvas
      ref={ref}
      width={W}
      height={H}
      className="absolute inset-0 w-full h-full"
      style={{ objectFit: "cover", imageRendering: "pixelated", background: SKY[4] }}
    />
  );
};

