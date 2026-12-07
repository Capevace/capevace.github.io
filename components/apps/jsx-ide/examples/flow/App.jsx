import { useEffect, useRef } from "react";
import { noise } from "./noise.js";
import "./styles.css";

// ── Flow field ── thousands of particles follow the angle of a slowly
// changing noise field and leave glowing trails. Click to scatter them.
const PARTICLES = 2500;
const NOISE_SCALE = 0.004; // smaller = wider, calmer swirls
const SPEED = 1.6;
const CURL = 4; // how many turns the noise maps to
const EVOLVE = 0.08; // how fast the field changes over time
const FADE = 0.05; // trail fade per frame: 0 = trails stay, 1 = no trails
const LINE_WIDTH = 1;
const PALETTE = ["#ff7ae0", "#2de2ff", "#ffd36b", "#b46cff"];

export default function App() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    let raf = 0, w = 0, h = 0, ps = [];

    const scatter = () => {
      ps = Array.from({ length: PARTICLES }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        life: Math.random() * 200,
        color: PALETTE[i % PALETTE.length],
      }));
    };

    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#05020c";
      ctx.fillRect(0, 0, w, h);
      scatter();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    fit();
    canvas.onclick = scatter;

    const draw = (time) => {
      const z = (time / 1000) * EVOLVE;
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = `rgba(5, 2, 12, ${FADE})`;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineWidth = LINE_WIDTH;

      // one path per colour: far fewer draw calls than one per particle
      for (const color of PALETTE) {
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        for (const p of ps) {
          if (p.color !== color) continue;
          const a = noise(p.x * NOISE_SCALE, p.y * NOISE_SCALE, z) * Math.PI * CURL;
          const nx = p.x + Math.cos(a) * SPEED;
          const ny = p.y + Math.sin(a) * SPEED;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(nx, ny);
          p.x = nx;
          p.y = ny;
          if (--p.life < 0 || nx < 0 || ny < 0 || nx > w || ny > h) {
            p.x = Math.random() * w;
            p.y = Math.random() * h;
            p.life = 100 + Math.random() * 200;
          }
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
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
