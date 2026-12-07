import { useEffect, useRef } from "react";
import "./styles.css";

// ── Barnsley fern (an iterated function system) ── a single point jumps
// around by four random affine maps; where it lands, the canvas glows.
const SHAPE = "fern"; // "fern" | "sierpinski" | "dragon" | "maple"
const CURL = 0.04; // bends the fern's fronds, try -0.04 or 0.1
const POINTS_PER_FRAME = 40000;
const MAX_POINTS = 3000000;
const COLOR = [125, 255, 155]; // r, g, b
const EXPOSURE = 2.5; // brightness of dense areas

// each map: [a, b, c, d, e, f, probability] for x' = a·x + b·y + e, y' = c·x + d·y + f
const SHAPES = {
  fern: [
    [0, 0, 0, 0.16, 0, 0, 0.01],
    [0.85, CURL, -CURL, 0.85, 0, 1.6, 0.85],
    [0.2, -0.26, 0.23, 0.22, 0, 1.6, 0.07],
    [-0.15, 0.28, 0.26, 0.24, 0, 0.44, 0.07],
  ],
  sierpinski: [
    [0.5, 0, 0, 0.5, 0, 0, 0.33],
    [0.5, 0, 0, 0.5, 0.5, 0, 0.33],
    [0.5, 0, 0, 0.5, 0.25, 0.433, 0.34],
  ],
  dragon: [
    [0.824074, 0.281482, -0.212346, 0.864198, -1.88229, -0.110607, 0.787473],
    [0.088272, 0.520988, -0.463889, -0.377778, 0.78536, 8.095795, 0.212527],
  ],
  maple: [
    [0.14, 0.01, 0, 0.51, -0.08, -1.31, 0.1],
    [0.43, 0.52, -0.45, 0.5, 1.49, -0.75, 0.35],
    [0.45, -0.49, 0.47, 0.47, -1.62, -0.74, 0.35],
    [0.49, 0, 0, 0.51, 0.02, 1.62, 0.2],
  ],
};

export default function App() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const maps = SHAPES[SHAPE] ?? SHAPES.fern;
    const sum = maps.reduce((s, m) => s + m[6], 0);
    // log(n + 1) for every hit count, looked up instead of computed per pixel
    const LOG = new Float32Array(65536).map((_, i) => Math.log(i + 1));
    let raf = 0, W, H, hits, img, px32, total, max, x, y, bounds;

    // find the shape's extent first, so it fills the canvas whatever the maps are
    const measure = () => {
      let px = 0, py = 0;
      const b = [Infinity, Infinity, -Infinity, -Infinity];
      for (let i = 0; i < 20000; i++) {
        [px, py] = step(px, py);
        if (i < 20) continue;
        b[0] = Math.min(b[0], px); b[1] = Math.min(b[1], py);
        b[2] = Math.max(b[2], px); b[3] = Math.max(b[3], py);
      }
      return b;
    };

    const step = (px, py) => {
      let r = Math.random() * sum;
      let m = maps[maps.length - 1];
      for (const candidate of maps) {
        if ((r -= candidate[6]) <= 0) {
          m = candidate;
          break;
        }
      }
      const [a, b, c, d, e, f] = m;
      return [a * px + b * py + e, c * px + d * py + f];
    };

    const reset = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.width = Math.round(canvas.clientWidth * dpr);
      H = canvas.height = Math.round(canvas.clientHeight * dpr);
      hits = new Uint16Array(W * H);
      img = ctx.createImageData(W, H);
      px32 = new Uint32Array(img.data.buffer);
      total = 0; max = 1; x = 0; y = 0;
      bounds = measure();
    };

    const frame = () => {
      const [x0, y0, x1, y1] = bounds;
      const s = Math.min((W * 0.9) / (x1 - x0), (H * 0.92) / (y1 - y0));
      const ox = (W - (x1 - x0) * s) / 2, oy = (H - (y1 - y0) * s) / 2;
      if (total < MAX_POINTS) {
        for (let i = 0; i < POINTS_PER_FRAME; i++) {
          [x, y] = step(x, y);
          const px = Math.floor(ox + (x - x0) * s);
          const py = Math.floor(H - oy - (y - y0) * s); // y up
          if (px < 0 || py < 0 || px >= W || py >= H) continue;
          const o = py * W + px;
          if (hits[o] < 65535) hits[o]++;
          if (hits[o] > max) max = hits[o];
        }
        total += POINTS_PER_FRAME;
        // log tone-mapping: one hit is visible, dense areas don't blow out
        const g = EXPOSURE / LOG[max];
        const bg = (255 << 24) | (16 << 16) | (2 << 8) | 6; // ABGR: #060210
        for (let i = 0; i < hits.length; i++) {
          const h = hits[i];
          if (h === 0) {
            px32[i] = bg;
            continue;
          }
          const k = Math.min(1, LOG[h] * g);
          const r = 6 + (COLOR[0] - 6) * k, gr = 2 + (COLOR[1] - 2) * k, b = 16 + (COLOR[2] - 16) * k;
          px32[i] = (255 << 24) | (b << 16) | (gr << 8) | r;
        }
        ctx.putImageData(img, 0, 0);
      }
      raf = requestAnimationFrame(frame);
    };

    reset();
    const ro = new ResizeObserver(reset);
    ro.observe(canvas);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} />;
}
