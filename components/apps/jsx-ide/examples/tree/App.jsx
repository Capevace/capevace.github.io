import { useEffect, useRef } from "react";
import "./styles.css";

// ── Recursive fractal tree, swaying in the wind ── every branch splits into
// two smaller ones until DEPTH runs out. Change the angle and watch it grow.
const DEPTH = 10; // levels of branching (each level doubles the branches)
const BRANCH_ANGLE = 24; // degrees between a branch and its parent
const SHRINK = 0.7; // each branch is this much shorter than its parent
const TRUNK = 0.22; // trunk length, relative to the canvas height
const WIND = 1.0; // 0 = still air
const GUSTS = 0.6; // how often the wind changes, per second
const RANDOMNESS = 0.25; // 0 = perfectly symmetric
const SEASON = "spring"; // "spring" | "autumn" | "neon" | "winter"

const SEASONS = {
  spring: { sky: ["#2b1055", "#ff9ec7"], wood: "#3a1f2e", leaves: ["#ffb7d5", "#ff7ae0", "#fff0f6"] },
  autumn: { sky: ["#1e1433", "#ff9a5a"], wood: "#2a160f", leaves: ["#ff6a00", "#ffd000", "#c2410c"] },
  neon: { sky: ["#05011a", "#2b1055"], wood: "#ff4fd8", leaves: ["#2de2ff", "#7ef9ff", "#ffffff"] },
  winter: { sky: ["#0b1f3a", "#a8c6ff"], wood: "#1a1a2e", leaves: [] },
};

// deterministic pseudo-random per branch, so the tree keeps its shape
const hash = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

export default function App() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const s = SEASONS[SEASON] ?? SEASONS.spring;
    let raf = 0, w = 0, h = 0;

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

    const spread = (BRANCH_ANGLE * Math.PI) / 180;

    const branch = (x, y, len, angle, depth, id, t, gust) => {
      // the wind bends thin branches more than thick ones
      const level = DEPTH - depth;
      const sway = WIND * gust * 0.012 * level + WIND * 0.02 * Math.sin(t * 2.3 + id * 0.7) * level * 0.3;
      const a = angle + sway;
      const x2 = x + Math.sin(a) * len;
      const y2 = y - Math.cos(a) * len;
      ctx.strokeStyle = s.wood;
      ctx.lineWidth = Math.max(0.6, depth * depth * 0.12);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      if (depth <= 1) {
        if (s.leaves.length) {
          ctx.fillStyle = s.leaves[id % s.leaves.length];
          ctx.beginPath();
          ctx.arc(x2, y2, 1.5 + hash(id) * 2, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }
      const r1 = 1 + (hash(id * 2) - 0.5) * RANDOMNESS * 2;
      const r2 = 1 + (hash(id * 2 + 1) - 0.5) * RANDOMNESS * 2;
      branch(x2, y2, len * SHRINK * r1, a - spread * r2, depth - 1, id * 2, t, gust);
      branch(x2, y2, len * SHRINK * r2, a + spread * r1, depth - 1, id * 2 + 1, t, gust);
    };

    const draw = (time) => {
      const t = time / 1000;
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, s.sky[0]);
      sky.addColorStop(1, s.sky[1]);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#00000055";
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.94, w * 0.35, h * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();

      // gusts: slow layered sines
      const gust = Math.sin(t * GUSTS) + 0.5 * Math.sin(t * GUSTS * 2.7 + 1) + 0.25;
      ctx.lineCap = "round";
      branch(w / 2, h * 0.94, h * TRUNK, 0, DEPTH, 1, t, gust);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} />;
}
