// Green-on-black history graph, Win2000 Task Manager style. Drawn on a
// canvas only when the data ticks (1 Hz) or the box resizes; no animation loop.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { HISTORY } from "./probe";

const GRID = 12;

export const Graph: React.FC<{ values: number[]; max: number; tick: number; label: string }> = ({ values, max, tick, label }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const r = e.contentRect;
      setSize((s) => (s.w === Math.round(r.width) && s.h === Math.round(r.height) ? s : { w: Math.round(r.width), h: Math.round(r.height) }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx || !size.w || !size.h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== size.w * dpr || c.height !== size.h * dpr) {
      c.width = size.w * dpr;
      c.height = size.h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { w, h } = size;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);

    // grid scrolls left one step per sample, like the real thing
    const step = w / (HISTORY - 1);
    const shift = (tick * step) % GRID;
    ctx.strokeStyle = "#00703a";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = w - shift; x >= 0; x -= GRID) {
      ctx.moveTo(Math.round(x) + 0.5, 0);
      ctx.lineTo(Math.round(x) + 0.5, h);
    }
    for (let y = h; y >= 0; y -= GRID) {
      ctx.moveTo(0, Math.round(y) - 0.5);
      ctx.lineTo(w, Math.round(y) - 0.5);
    }
    ctx.stroke();

    if (values.length < 2 || max <= 0) return;
    const x0 = w - (values.length - 1) * step;
    const yOf = (v: number) => h - 2 - Math.min(1, Math.max(0, v / max)) * (h - 4);
    ctx.beginPath();
    values.forEach((v, i) => (i ? ctx.lineTo(x0 + i * step, yOf(v)) : ctx.moveTo(x0, yOf(v))));
    ctx.lineTo(w, h);
    ctx.lineTo(x0, h);
    ctx.closePath();
    ctx.fillStyle = "rgba(0, 255, 0, 0.14)";
    ctx.fill();
    ctx.beginPath();
    values.forEach((v, i) => (i ? ctx.lineTo(x0 + i * step, yOf(v)) : ctx.moveTo(x0, yOf(v))));
    ctx.strokeStyle = "#00ff00";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }, [tick, size, values, max]);

  return <canvas ref={ref} className="tm-graph" role="img" aria-label={label} />;
};

/** The tall LED bar next to the graphs */
export const Meter: React.FC<{ value: number; max: number; text: string; label: string }> = ({ value, max, text, label }) => {
  const lit = max > 0 ? Math.round(Math.min(1, Math.max(0, value / max)) * 14) : 0;
  return (
    <div className="tm-meter" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value)}>
      <div className="tm-meter-leds" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} data-on={14 - i <= lit || undefined} />
        ))}
      </div>
      <span className="tm-meter-text">{text}</span>
    </div>
  );
};
