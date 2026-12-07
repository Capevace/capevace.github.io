import { useEffect, useRef, useState } from "react";
import "./styles.css";

// ── Conway's Game of Life ── draw with the mouse, Space pauses.
// RULE is "B<born>/S<survive>": a dead cell with a "born" number of live
// neighbours comes alive, a live one with a "survive" number stays alive.
const CELL = 7; // cell size in pixels
const DENSITY = 0.3; // share of cells alive at the start
const FPS = 24; // generations per second
const RULE = "B3/S23"; // try "B36/S23" (HighLife) or "B3678/S34678" (Day & Night)
const WRAP = true; // the edges wrap around (a torus)
const ALIVE = "#ff7ae0";
const GHOSTS = 0.82; // how slowly dead cells fade: 0 = gone at once

const parse = (rule) => {
  const m = /B(\d*)\/S(\d*)/i.exec(rule) ?? ["", "3", "23"];
  const set = (s) => Array.from({ length: 9 }, (_, n) => s.includes(String(n)));
  return { born: set(m[1]), survive: set(m[2]) };
};

export default function App() {
  const ref = useRef(null);
  const [running, setRunning] = useState(true);
  const [gen, setGen] = useState(0);
  const api = useRef({});

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const { born, survive } = parse(RULE);
    let cols = 0, rows = 0, cells, next, ghost, raf = 0, last = 0, g = 0, dpr = 1;

    const randomize = () => {
      for (let i = 0; i < cells.length; i++) cells[i] = Math.random() < DENSITY ? 1 : 0;
      ghost.fill(0);
      g = 0;
    };
    const fit = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      cols = Math.max(1, Math.floor(canvas.clientWidth / CELL));
      rows = Math.max(1, Math.floor(canvas.clientHeight / CELL));
      cells = new Uint8Array(cols * rows);
      next = new Uint8Array(cols * rows);
      ghost = new Float32Array(cols * rows);
      randomize();
      paint();
    };

    const step = () => {
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          let n = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (!dx && !dy) continue;
              let xx = x + dx, yy = y + dy;
              if (WRAP) {
                xx = (xx + cols) % cols;
                yy = (yy + rows) % rows;
              } else if (xx < 0 || yy < 0 || xx >= cols || yy >= rows) continue;
              n += cells[yy * cols + xx];
            }
          }
          const i = y * cols + x;
          next[i] = cells[i] ? (survive[n] ? 1 : 0) : born[n] ? 1 : 0;
          ghost[i] = cells[i] && !next[i] ? 1 : ghost[i] * GHOSTS;
        }
      }
      [cells, next] = [next, cells];
      g++;
    };

    const paint = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#0e0820";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const s = CELL - (CELL > 3 ? 1 : 0);
      ctx.fillStyle = "#7a2fc0";
      for (let i = 0; i < cells.length; i++) {
        if (ghost[i] > 0.05 && !cells[i]) {
          ctx.globalAlpha = ghost[i] * 0.6;
          ctx.fillRect((i % cols) * CELL, Math.floor(i / cols) * CELL, s, s);
        }
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = ALIVE;
      for (let i = 0; i < cells.length; i++) {
        if (cells[i]) ctx.fillRect((i % cols) * CELL, Math.floor(i / cols) * CELL, s, s);
      }
    };

    const loop = (t) => {
      if (api.current.running && t - last >= 1000 / FPS) {
        last = t;
        step();
        paint();
        setGen(g);
      }
      raf = requestAnimationFrame(loop);
    };

    // drawing with the pointer
    let drawing = false;
    const at = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = Math.floor((e.clientX - r.left) / CELL), y = Math.floor((e.clientY - r.top) / CELL);
      if (x >= 0 && y >= 0 && x < cols && y < rows) {
        cells[y * cols + x] = 1;
        paint();
      }
    };
    canvas.onpointerdown = (e) => {
      drawing = true;
      canvas.setPointerCapture(e.pointerId);
      at(e);
    };
    canvas.onpointermove = (e) => drawing && at(e);
    canvas.onpointerup = () => (drawing = false);

    api.current.randomize = () => (randomize(), paint(), setGen(0));
    api.current.clear = () => (cells.fill(0), ghost.fill(0), (g = 0), paint(), setGen(0));
    api.current.step = () => (step(), paint(), setGen(g));

    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  api.current.running = running;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === " ") {
        e.preventDefault();
        setRunning((r) => !r);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="life">
      <canvas ref={ref} />
      <div className="bar">
        <button onClick={() => setRunning(!running)}>{running ? "❚❚ Pause" : "▶ Play"}</button>
        <button onClick={() => api.current.step()} disabled={running}>Step</button>
        <button onClick={() => api.current.randomize()}>Random</button>
        <button onClick={() => api.current.clear()}>Clear</button>
        <span>
          gen {gen} · {RULE}
        </span>
      </div>
    </div>
  );
}
