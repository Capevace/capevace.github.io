import { useEffect, useRef, useState } from "react";
import "./styles.css";

// ── Harmonograph ── two damped pendulums draw a curve. The sliders are React
// state; the canvas redraws whenever they change.
const START = { fx: 3, fy: 2, phase: 0.5, damping: 0.4, rotate: 1.0 };
const STEPS = 12000; // points along the curve
const LINE_WIDTH = 1.2;
const COLORS = ["#ff7ae0", "#ffd36b", "#2de2ff"]; // gradient along the curve
const ANIMATE = true; // let the phase drift slowly

const SLIDERS = [
  { key: "fx", label: "x frequency", min: 1, max: 8, step: 0.01 },
  { key: "fy", label: "y frequency", min: 1, max: 8, step: 0.01 },
  { key: "phase", label: "phase", min: 0, max: 6.28, step: 0.01 },
  { key: "damping", label: "damping", min: 0, max: 2, step: 0.01 },
  { key: "rotate", label: "rotation", min: 0, max: 3, step: 0.01 },
];

export default function App() {
  const [p, setP] = useState(START);
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    let raf = 0;

    const draw = (time) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#0e0820";
      ctx.fillRect(0, 0, w, h);

      const drift = ANIMATE ? time / 4000 : 0;
      const R = Math.min(w, h) * 0.45;
      const grad = ctx.createLinearGradient(0, 0, w, h);
      COLORS.forEach((c, i) => grad.addColorStop(i / (COLORS.length - 1), c));
      ctx.strokeStyle = grad;
      ctx.lineWidth = LINE_WIDTH;
      ctx.beginPath();
      for (let i = 0; i < STEPS; i++) {
        const t = (i / STEPS) * 60;
        const decay = Math.exp((-p.damping * t) / 20);
        const x = Math.sin(t * p.fx + p.phase + drift) * decay;
        const y = Math.sin(t * p.fy) * decay;
        const a = t * p.rotate * 0.02;
        const px = w / 2 + R * (x * Math.cos(a) - y * Math.sin(a));
        const py = h / 2 + R * (x * Math.sin(a) + y * Math.cos(a));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      if (ANIMATE) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [p]);

  return (
    <div className="app">
      <canvas ref={ref} />
      <aside>
        {SLIDERS.map((s) => (
          <label key={s.key}>
            <span>
              {s.label} <b>{p[s.key].toFixed(2)}</b>
            </span>
            <input
              type="range"
              min={s.min}
              max={s.max}
              step={s.step}
              value={p[s.key]}
              onChange={(e) => setP({ ...p, [s.key]: Number(e.target.value) })}
            />
          </label>
        ))}
        <button onClick={() => setP(START)}>Reset</button>
        <button onClick={() => setP({ ...p, fx: Math.round(p.fx), fy: Math.round(p.fy) })}>Snap to whole ratios</button>
      </aside>
    </div>
  );
}
