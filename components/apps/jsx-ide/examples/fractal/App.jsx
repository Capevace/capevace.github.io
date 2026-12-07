import { useEffect, useRef, useState } from "react";
import { makePalette } from "./palette.js";
import "./styles.css";

// ── Mandelbrot & Julia explorer ── click to zoom in, right-click (or
// Shift+click) to zoom out. Change a number and the image re-renders.
const MODE = "mandelbrot"; // "mandelbrot" | "julia"
const ITERATIONS = 160; // more = finer detail at deep zooms, but slower
const CENTER_X = -0.6;
const CENTER_Y = 0.0;
const ZOOM = 1; // 1 = whole set; each click zooms ×3
const JULIA_C = [-0.8, 0.156]; // the Julia constant, try [0.285, 0.01]
const PALETTE = "synthwave"; // "synthwave" | "fire" | "ocean" | "mono"
const COLOR_CYCLES = 3; // how often the palette repeats

export default function App() {
  const ref = useRef(null);
  const [view, setView] = useState({ x: MODE === "julia" ? 0 : CENTER_X, y: CENTER_Y, zoom: ZOOM });
  const [info, setInfo] = useState("");

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const lut = makePalette(PALETTE, 1024);
    let raf = 0, row = 0, W = 0, H = 0, img, scale = 1, t0 = 0;

    const start = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.width = Math.round(canvas.clientWidth * dpr);
      H = canvas.height = Math.round(canvas.clientHeight * dpr);
      if (!W || !H) return;
      img = ctx.createImageData(W, H);
      scale = 3.2 / view.zoom / Math.min(W, H); // complex units per pixel
      row = 0;
      t0 = performance.now();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(work);
    };

    const pixel = (px, py) => {
      let zx = view.x + (px - W / 2) * scale;
      let zy = view.y + (py - H / 2) * scale;
      let cx = zx, cy = zy;
      if (MODE === "julia") [cx, cy] = JULIA_C;
      else zx = zy = 0;
      let i = 0, x2 = zx * zx, y2 = zy * zy;
      while (x2 + y2 < 256 && i < ITERATIONS) {
        zy = 2 * zx * zy + cy;
        zx = x2 - y2 + cx;
        x2 = zx * zx;
        y2 = zy * zy;
        i++;
      }
      if (i >= ITERATIONS) return -1;
      // smooth colouring: fractional escape count
      return i + 1 - Math.log2(Math.log2(x2 + y2) / 2);
    };

    // render a few rows per frame so a heavy setting never freezes the page
    const work = () => {
      const data = img.data;
      const until = performance.now() + 14;
      const first = row;
      while (row < H && performance.now() < until) {
        for (let x = 0; x < W; x++) {
          const v = pixel(x, row);
          const o = (row * W + x) * 4;
          if (v < 0) {
            data[o] = 8; data[o + 1] = 2; data[o + 2] = 20;
          } else {
            const c = lut[Math.floor((v / ITERATIONS) * COLOR_CYCLES * 1024 + 1024 * 8) % 1024];
            data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2];
          }
          data[o + 3] = 255;
        }
        row++;
      }
      ctx.putImageData(img, 0, 0, 0, first, W, row - first);
      if (row < H) raf = requestAnimationFrame(work);
      else setInfo(`${Math.round(performance.now() - t0)} ms`);
    };

    const ro = new ResizeObserver(start);
    ro.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [view]);

  const click = (e) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const s = 3.2 / view.zoom / Math.min(rect.width, rect.height);
    const out = e.shiftKey || e.button === 2;
    setView({
      x: view.x + (e.clientX - rect.left - rect.width / 2) * s,
      y: view.y + (e.clientY - rect.top - rect.height / 2) * s,
      zoom: out ? Math.max(0.5, view.zoom / 3) : view.zoom * 3,
    });
  };

  return (
    <>
      <canvas ref={ref} onClick={click} onContextMenu={click} />
      <div className="hud">
        {MODE} · x {view.x.toFixed(6)} · y {view.y.toFixed(6)} · zoom ×{view.zoom.toPrecision(3)} {info && `· ${info}`}
      </div>
    </>
  );
}
