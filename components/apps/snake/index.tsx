// Snake.exe for MateffyOS: a pixel snake on a canvas inside Win98 game chrome.
// The game state lives in a ref and is stepped on fixed ticks by a rAF loop
// that only runs while playing; React only re-renders on score/status changes.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { DPad } from "./DPad";
import { level, newGame, step, stepMs, turn, type Dir, type Game, type Status } from "./engine";
import { useElementSize, useMediaQuery } from "./hooks";
import { MenuBar, type MenuDef } from "./MenuBar";
import { draw } from "./render";
import { Screens, type HelpPage } from "./Screens";
import "./snake.css";

const HI_KEY = "mateffyos.snake.hi";
function readHi() {
  try {
    return Number(localStorage.getItem(HI_KEY)) || 0;
  } catch {
    return 0;
  }
}
function writeHi(n: number) {
  try {
    localStorage.setItem(HI_KEY, String(n));
  } catch {
    /* storage blocked: keep it for this session only */
  }
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
function gridFor(w: number, h: number) {
  const target = Math.min(w, h) < 360 ? 17 : 21;
  return { cols: clamp(Math.floor(w / target), 12, 30), rows: clamp(Math.floor(h / target), 10, 22) };
}

const KEYS: Record<string, Dir> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
  W: "up",
  S: "down",
  A: "left",
  D: "right",
};

type Ui = { status: Status; score: number; level: number; length: number };
const uiOf = (g: Game): Ui => ({ status: g.status, score: g.score, level: level(g), length: g.snake.length });

export default function App({ active, close }: { active: boolean; close: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const cellRef = useRef(0);

  const rootSize = useElementSize(rootRef);
  const field = useElementSize(fieldRef);
  const coarse = useMediaQuery("(pointer: coarse)");
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");

  const [ui, setUi] = useState<Ui>({ status: "ready", score: 0, level: 1, length: 3 });
  const [hi, setHi] = useState(readHi);
  const [newHi, setNewHi] = useState(false);
  const [help, setHelp] = useState<HelpPage | null>(null);
  const [canvasCss, setCanvasCss] = useState({ w: 0, h: 0 });

  const redraw = useCallback(() => {
    const g = gameRef.current;
    const ctx = canvasRef.current?.getContext("2d");
    if (g && ctx && cellRef.current > 0) draw(ctx, g, cellRef.current, { blink: !reduced });
  }, [reduced]);

  const sync = useCallback(() => {
    const g = gameRef.current;
    if (g) setUi(uiOf(g));
  }, []);

  // Integer device pixels per cell, so every cell edge is crisp
  const fit = useCallback(
    (g: Game, w: number, h: number) => {
      const dpr = window.devicePixelRatio || 1;
      const cell = Math.max(2, Math.floor(Math.min((w * dpr) / g.cols, (h * dpr) / g.rows)));
      cellRef.current = cell;
      const c = canvasRef.current!;
      c.width = g.cols * cell;
      c.height = g.rows * cell;
      setCanvasCss({ w: (g.cols * cell) / dpr, h: (g.rows * cell) / dpr });
      redraw();
    },
    [redraw],
  );

  useLayoutEffect(() => {
    if (!field || field.w < 40 || field.h < 40) return;
    let g = gameRef.current;
    const want = gridFor(field.w, field.h);
    // Before the first move the grid follows the window; afterwards it stays put
    if (!g || (g.status === "ready" && (g.cols !== want.cols || g.rows !== want.rows))) {
      g = gameRef.current = newGame(want.cols, want.rows);
      sync();
    }
    fit(g, field.w, field.h);
  }, [field, fit, sync]);

  const finish = useCallback(() => {
    const g = gameRef.current!;
    if (g.score > readHi() && g.score > 0) {
      writeHi(g.score);
      setHi(g.score);
      setNewHi(true);
    } else setNewHi(false);
  }, []);

  // Fixed-step loop, only while playing
  useEffect(() => {
    if (ui.status !== "playing") return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const frame = (now: number) => {
      const g = gameRef.current!;
      acc += Math.min(250, now - last);
      last = now;
      let changed = false;
      while (g.status === "playing" && acc >= stepMs(g)) {
        acc -= stepMs(g);
        const ev = step(g);
        changed = true;
        if (ev !== "none") sync();
      }
      if (changed) redraw();
      if (g.status === "over") {
        finish();
        sync();
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [ui.status, redraw, sync, finish]);

  const setStatus = useCallback(
    (s: Status) => {
      const g = gameRef.current;
      if (!g || g.status === s) return;
      g.status = s;
      sync();
      redraw();
    },
    [sync, redraw],
  );

  const restart = useCallback(
    (play: boolean) => {
      if (!field) return;
      const { cols, rows } = gridFor(field.w, field.h);
      const g = (gameRef.current = newGame(cols, rows));
      if (play) g.status = "playing";
      setNewHi(false);
      setHelp(null);
      sync();
      fit(g, field.w, field.h);
    },
    [field, sync, fit],
  );

  const steer = useCallback(
    (d: Dir) => {
      const g = gameRef.current;
      if (!g || help) return;
      if (g.status === "over") return;
      turn(g, d);
      if (g.status !== "playing") setStatus("playing");
    },
    [help, setStatus],
  );

  const togglePause = useCallback(() => {
    const g = gameRef.current;
    if (!g || help) return;
    if (g.status === "playing") setStatus("paused");
    else if (g.status === "paused" || g.status === "ready") setStatus("playing");
  }, [help, setStatus]);

  // Pause when the window loses focus or the tab is hidden
  useEffect(() => {
    if (!active && gameRef.current?.status === "playing") setStatus("paused");
  }, [active, setStatus]);
  useEffect(() => {
    const on = () => document.hidden && gameRef.current?.status === "playing" && setStatus("paused");
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, [setStatus]);

  // Keyboard, only while our window is focused
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const d = KEYS[e.key];
      const g = gameRef.current;
      if (d) {
        e.preventDefault();
        steer(d);
      } else if (e.key === " " || e.key === "p" || e.key === "P") {
        e.preventDefault();
        togglePause();
      } else if (e.key === "F2" || (e.key === "Enter" && g?.status === "over")) {
        e.preventDefault();
        restart(e.key === "Enter");
      } else if (e.key === "Escape" && help) {
        setHelp(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, steer, togglePause, restart, help]);

  // Swipes (any pointer) and taps on the playfield
  const swipe = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const s = swipe.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
    swipe.current = { x: e.clientX, y: e.clientY, moved: true };
  };
  const onPointerUp = () => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || s.moved || help) return;
    const st = gameRef.current?.status;
    if (st === "ready" || st === "paused") setStatus("playing");
    else if (st === "playing" && coarse) setStatus("paused");
  };

  const menus: MenuDef[] = [
    {
      label: "Game",
      items: [
        { label: "New Game", key: "F2", onSelect: () => restart(false) },
        { label: ui.status === "paused" ? "Resume" : "Pause", key: "P", onSelect: togglePause },
        "sep",
        { label: "Exit", onSelect: close },
      ],
    },
    {
      label: "Help",
      items: [
        { label: "Controls", onSelect: () => (gameRef.current?.status === "playing" && setStatus("paused"), setHelp("controls")) },
        { label: "About Snake.exe", onSelect: () => (gameRef.current?.status === "playing" && setStatus("paused"), setHelp("about")) },
      ],
    },
  ];

  const padMode = !coarse ? "none" : rootSize && rootSize.w > rootSize.h * 1.15 ? "right" : "below";

  return (
    <div className="sn-root" ref={rootRef}>
      <MenuBar menus={menus} />
      <div className="sn-bar">
        <div className="sn-field-thin">
          Score <b>{ui.score}</b>
        </div>
        <div className="sn-field-thin">
          Hi <b>{Math.max(hi, ui.score)}</b>
        </div>
        <div className="sn-field-thin">
          Level <b>{ui.level}</b>
        </div>
      </div>
      <div className="sn-main" data-pad={padMode}>
        <div
          className="sn-well"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (swipe.current = null)}
        >
          <div className="sn-field" ref={fieldRef}>
            <canvas
              ref={canvasRef}
              className="sn-canvas"
              style={{ width: canvasCss.w, height: canvasCss.h }}
              aria-label={`Snake playfield, score ${ui.score}`}
              role="img"
            />
            <Screens
              status={ui.status}
              help={help}
              score={ui.score}
              hi={hi}
              newHi={newHi}
              touch={coarse}
              onPlay={() => restart(true)}
              onCloseHelp={() => setHelp(null)}
            />
          </div>
        </div>
        {padMode !== "none" && <DPad onDir={steer} />}
      </div>
    </div>
  );
}
