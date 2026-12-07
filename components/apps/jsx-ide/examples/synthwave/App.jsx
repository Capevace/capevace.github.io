import { useEffect, useRef } from "react";
import "./styles.css";

// ── Synthwave sunset ── edit a number, the picture updates as you type.
// Tip: hold Alt (Option) and drag a number left/right to scrub it.
const SPEED = 1.0; // how fast the grid rolls towards you
const GRID_LINES = 18; // lines running to the horizon
const HORIZON = 0.6; // horizon height: 0 = top, 1 = bottom
const SUN_SIZE = 0.24; // sun radius, relative to the shorter side
const SUN_STRIPES = 7; // gaps cut into the sun
const STARS = 140;
const MOUNTAINS = true;
const PALETTE = "sunset"; // "sunset" | "miami" | "matrix" | "ice"

const PALETTES = {
  sunset: { sky: ["#0b0320", "#2b1055", "#d4418e"], sun: ["#ffe66b", "#ff7ae0"], grid: "#ff4fd8", floor: "#12052a", hills: "#1b0b3a" },
  miami: { sky: ["#05011a", "#3a0f6e", "#ff6ec7"], sun: ["#fff27a", "#ff2d95"], grid: "#2de2ff", floor: "#070024", hills: "#1d0640" },
  matrix: { sky: ["#000500", "#002a0a", "#0b6e2a"], sun: ["#d7ff8a", "#1dd75b"], grid: "#2bff6a", floor: "#000a02", hills: "#001a07" },
  ice: { sky: ["#020615", "#0b2a5a", "#7ad7ff"], sun: ["#ffffff", "#8ae1ff"], grid: "#9be8ff", floor: "#02081a", hills: "#0a1b3d" },
};

// tiny seeded random, so the stars and hills stay put between edits
function rng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

export default function App() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const pal = PALETTES[PALETTE] ?? PALETTES.sunset;
    let w = 0, h = 0, frame = 0;

    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    fit();

    const r = rng(42);
    const stars = Array.from({ length: STARS }, () => ({ x: r(), y: r(), s: r() * 1.4 + 0.3, p: r() * 6 }));
    const hills = Array.from({ length: 24 }, (_, i) => 0.3 + 0.7 * Math.abs(Math.sin(i * 1.7 + r() * 2)) * r());

    const draw = (time) => {
      const t = time / 1000;
      const hy = h * HORIZON;

      // sky
      const sky = ctx.createLinearGradient(0, 0, 0, hy);
      sky.addColorStop(0, pal.sky[0]);
      sky.addColorStop(0.55, pal.sky[1]);
      sky.addColorStop(1, pal.sky[2]);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, hy);

      // stars
      for (const s of stars) {
        if (s.y * hy > hy * 0.85) continue;
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + s.p);
        ctx.fillStyle = "#fff";
        ctx.fillRect(s.x * w, s.y * hy, s.s, s.s);
      }
      ctx.globalAlpha = 1;

      // sun with stripes cut out of its lower half
      const R = Math.min(w, h) * SUN_SIZE;
      const cx = w / 2, cy = hy - R * 0.35;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();
      const sun = ctx.createLinearGradient(0, cy - R, 0, cy + R);
      sun.addColorStop(0, pal.sun[0]);
      sun.addColorStop(1, pal.sun[1]);
      ctx.fillStyle = sun;
      ctx.shadowColor = pal.sun[1];
      ctx.shadowBlur = 40;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      ctx.shadowBlur = 0;
      const scroll = (t * 0.25 * SPEED) % 1;
      for (let i = 0; i < SUN_STRIPES; i++) {
        const k = (i + scroll) / SUN_STRIPES; // 0 at the middle, 1 at the bottom
        const y = cy + k * R;
        ctx.fillStyle = pal.sky[2];
        ctx.fillRect(cx - R, y, R * 2, 1 + k * R * 0.09);
      }
      ctx.restore();

      // mountains
      if (MOUNTAINS) {
        ctx.fillStyle = pal.hills;
        ctx.beginPath();
        ctx.moveTo(0, hy);
        hills.forEach((v, i) => {
          const x = (i / (hills.length - 1)) * w;
          const edge = Math.abs(i / (hills.length - 1) - 0.5) * 2; // taller at the sides
          ctx.lineTo(x, hy - v * h * 0.16 * edge * edge);
        });
        ctx.lineTo(w, hy);
        ctx.fill();
      }

      // floor
      ctx.fillStyle = pal.floor;
      ctx.fillRect(0, hy, w, h - hy);
      ctx.strokeStyle = pal.grid;
      ctx.shadowColor = pal.grid;
      ctx.shadowBlur = 8;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      // lines to the vanishing point
      for (let i = -GRID_LINES; i <= GRID_LINES; i++) {
        const x = w / 2 + (i / GRID_LINES) * w * 1.6;
        ctx.moveTo(w / 2 + (x - w / 2) * 0.02, hy);
        ctx.lineTo(x, h);
      }
      // cross lines, spaced by perspective and rolling towards you
      const roll = (t * SPEED) % 1;
      for (let z = 0; z < 24; z++) {
        const d = z + 1 - roll;
        const y = hy + (h - hy) * (1 / d) * 0.9;
        if (y > h) continue;
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // haze on the horizon
      const haze = ctx.createLinearGradient(0, hy - 30, 0, hy + 30);
      haze.addColorStop(0, "transparent");
      haze.addColorStop(0.5, pal.sky[2] + "88");
      haze.addColorStop(1, "transparent");
      ctx.fillStyle = haze;
      ctx.fillRect(0, hy - 30, w, 60);

      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} />;
}
