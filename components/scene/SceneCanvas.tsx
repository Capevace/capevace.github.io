import React, { useEffect, useRef } from "react";
import { animate, motionValue, type MotionValue } from "framer-motion";
import ferrariUrl from "../../assets/ferrari-stacked.mp4";
import serverUrl from "../../assets/server-trimmed.webp";
import { PALMS, SERVERS_LEFT, SERVERS_RIGHT, palmSway, serverDelay, type ServerDef } from "./geometry";
import { SceneGL, type SceneState } from "./SceneGL";

// Drives the WebGL scene with the original scene's animations: the same
// framer-motion transitions (springs, tweens, delays) on plain motion values,
// started under the same rule framer-motion's components follow: a value
// animates when its target changes, with the transition in effect then.

type Vals = Record<string, number>;
type Tr = Record<string, unknown>;
const DEFAULTS: Vals = { x: 0, y: 0, scale: 1, scaleX: 1, scaleY: 1, rotate: 0, opacity: 1, blur: 0 };

class Item {
  mv: Record<string, MotionValue<number>> = {};
  private target: Vals | null = null;
  constructor(public initial: Vals) {
    this.reset();
  }
  reset() {
    for (const k in this.mv) this.mv[k].stop();
    this.mv = {};
    for (const k in this.initial) this.mv[k] = motionValue(this.initial[k]);
    this.target = null;
  }
  private value(k: string) {
    return (this.mv[k] ??= motionValue(DEFAULTS[k]));
  }
  get(k: string) {
    return this.value(k).get();
  }
  /** Animate the keys whose target changed; resolves when they have finished */
  set(target: Vals, transition: Tr): Promise<void> | null {
    const changed = Object.keys(target).filter((k) => !this.target || this.target[k] !== target[k]);
    this.target = { ...target };
    if (!changed.length) return null;
    return Promise.all(changed.map((k) => animate(this.value(k), target[k], transition as never))).then(() => undefined);
  }
  /** One value only (hover), from wherever it is now */
  to(k: string, v: number, transition: Tr) {
    return animate(this.value(k), v, transition as never);
  }
  get last() {
    return this.target;
  }
}

const EASE_SCENE = [0.25, 0.46, 0.45, 0.94];

export interface SceneCanvasProps {
  isExiting: boolean;
  isReturning: boolean;
  /** Servers whose entrance has finished (they then react to hover) */
  serversAnimated: ReadonlySet<string>;
  onServerAnimated: (key: string) => void;
  /** WebGL2 isn't available: the caller shows the fallback scene */
  onUnsupported: () => void;
  /** First frame is on screen */
  onReady?: () => void;
}

export const SceneCanvas: React.FC<SceneCanvasProps> = ({ isExiting, isReturning, serversAnimated, onServerAnimated, onUnsupported, onReady }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const props = useRef({ isExiting, isReturning, serversAnimated });
  props.current = { isExiting, isReturning, serversAnimated };

  // ── animated elements (created once, with the original initial values) ──
  const els = useRef<ReturnType<typeof createItems> | null>(null);
  if (!els.current) els.current = createItems();
  const E = els.current;

  // ── targets and transitions, exactly as the old motion components had them ──
  const sync = () => {
    const { isExiting: ex, isReturning: ret, serversAnimated: done } = props.current;
    const sunT = ex
      ? { type: "tween", delay: 0.1, duration: 0.5 }
      : ret
        ? { type: "spring", stiffness: 100, damping: 20, delay: 0.2 }
        : { duration: 5, delay: 0.75, ease: EASE_SCENE };
    const sunTarget = ex ? { y: 200, opacity: 0, blur: 10 } : { y: 0, opacity: 1, blur: 5 };
    E.halo.set(sunTarget, sunT);
    E.sun.set(sunTarget, sunT);
    E.mountainsLeft.set(
      ex ? { opacity: 0, x: -100, y: 100 } : { opacity: 1, x: 0, y: 0 },
      ex ? { type: "tween", delay: 0.15, duration: 0.4 } : ret ? { type: "spring", stiffness: 150, damping: 20, delay: 0.1 } : { duration: 2, delay: 0.4, ease: "easeOut" },
    );
    E.mountainsRight.set(
      ex ? { opacity: 0, x: 100, y: 100 } : { opacity: 1, x: 0, y: 0 },
      ex ? { type: "tween", delay: 0.2, duration: 0.4 } : ret ? { type: "spring", stiffness: 150, damping: 20, delay: 0.15 } : { duration: 2, delay: 0.4, ease: "easeOut" },
    );
    const floorT = ex ? { type: "tween", delay: 0.1, duration: 0.4 } : ret ? { type: "spring", stiffness: 200, damping: 25, delay: 0.35 } : { duration: 1, delay: 0.2 };
    E.floor.set({ opacity: ex ? 0 : 1 }, floorT);
    E.lines.set({ opacity: ex ? 0 : 1 }, floorT);
    PALMS.forEach((p, i) => {
      const delay = ret ? p.delay * 0.5 : p.delay;
      const entranceDelay = ret ? delay * 0.5 : delay;
      E.palms[i].set(
        ex ? { opacity: 0, y: 150, rotate: p.flip ? 20 : -20 } : { opacity: 1, y: 0, rotate: 0 },
        ex
          ? { type: "tween", delay: delay * 0.3, duration: 0.4 }
          : ret
            ? { type: "spring", stiffness: 300, damping: 25, delay: entranceDelay }
            : { duration: 1.2, delay: entranceDelay, ease: EASE_SCENE },
      );
    });
    const walls: [ServerDef[], "left" | "right", typeof E.serversLeft][] = [
      [SERVERS_LEFT, "left", E.serversLeft],
      [SERVERS_RIGHT, "right", E.serversRight],
    ];
    for (const [defs, side, items] of walls) {
      const dir = side === "left" ? -1 : 1;
      defs.forEach((sv, i) => {
        const key = `${side}-${i}`;
        const t = {
          type: ex ? "tween" : "spring",
          stiffness: ex ? undefined : 400,
          damping: ex ? undefined : 25,
          delay: serverDelay(sv.delay, i, done.has(key), ex, ret),
          duration: ex ? 0.3 : undefined,
        };
        items[i].box.set(
          ex
            ? { x: sv.x + dir * 9 * sv.scale, y: sv.y + 100, scale: sv.scale, scaleY: 0.75, opacity: 0 }
            : { x: sv.x + dir * 9 * sv.scale, y: sv.y - 9 * sv.scale, scale: sv.scale, scaleY: 0.75, opacity: 1 },
          t,
        );
        const flip = side === "left" ? { scaleX: -1 } : {};
        const p = items[i].img.set(
          ex ? { x: sv.x, y: sv.y + 100, scale: sv.scale, ...flip, opacity: 0 } : { x: sv.x, y: sv.y, scale: sv.scale, ...flip, opacity: 1 },
          t,
        );
        items[i].transition = t;
        p?.then(() => onServerAnimated(key));
      });
    }
    syncFerrari();
  };

  // The Ferrari was keyed by isReturning: a return remounts it with the
  // "return" start values and seeks the video to 2 s before its end.
  const ferrariKey = useRef<string | null>(null);
  const syncFerrari = () => {
    const { isExiting: ex, isReturning: ret } = props.current;
    const key = ret ? "return" : "initial";
    const f = E.ferrari;
    const video = videoRef.current;
    if (ferrariKey.current !== null && ferrariKey.current !== key) {
      f.initial = ret ? { scale: 0.5, y: 0, x: 0, opacity: 0 } : { scale: 0.05, opacity: 0, y: -30, x: -15 };
      f.reset();
      if (video) {
        video.pause();
        if (ret) {
          video.currentTime = Math.max(0, (video.duration || 10) - 2);
          void video.play().catch(() => undefined);
        } else video.currentTime = 0;
      }
    }
    ferrariKey.current = key;
    f.set(
      ex ? { scale: 0.5, y: 0, x: 0, opacity: 0 } : ret ? { scale: 0.5, y: 0, x: 0, opacity: 1 } : { scale: 0.5, opacity: 1, y: 0, x: 0 },
      ex ? { type: "tween", delay: 0.1, duration: 0.4 } : ret ? { type: "tween", delay: 0.3, duration: 0.3 } : { duration: 2, delay: 0.8, ease: "easeIn" },
    );
  };

  // The intro starts once the scene can draw (on a slow phone that can be a
  // moment after the page appears; until then it shows its first frame, the
  // sky). After that, targets follow the props on every render; children's
  // effects run before the parent's, like the old motion components' did.
  const [canDraw, setCanDraw] = React.useState(false);
  useEffect(() => {
    if (canDraw) sync();
  });

  // Video: starts 200 ms before the Ferrari's scale-in ends (framer onUpdate)
  useEffect(() => {
    const f = E.ferrari;
    const check = () => {
      const { isExiting: ex, isReturning: ret } = props.current;
      const v = videoRef.current;
      if (v && !ex && !ret && f.get("scale") > 0.47 && v.paused) void v.play().catch(() => undefined);
    };
    const offs = ["scale", "opacity", "x", "y"].map((k) => f.mv[k]?.on("change", check));
    return () => offs.forEach((o) => o?.());
    // re-subscribe after a remount of the values (return)
  }, [isReturning]);

  // ── renderer + frame loop (set up after the first paint, outside hydration) ──
  useEffect(() => {
    const canvas = canvasRef.current!;
    let gl: SceneGL;
    try {
      gl = new SceneGL(canvas);
    } catch {
      onUnsupported();
      return;
    }
    let alive = true;
    let ready = false;
    let raf = 0;
    let last = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const software = gl.software;
    const minFrameMs = software ? 1000 / 31 : 1000 / 61;
    // ambient clock: absolute page time like the old Web Animations; frozen
    // while the scene is away (or for reduced motion, at mount time)
    let ambient = performance.now();
    let frozen: number | null = reduced ? ambient : null;
    let freezeOverride: number | null = null;
    let videoDirty = true;

    const state = (): SceneState => {
      const now = performance.now();
      const running = frozen === null && !props.current.isExiting;
      if (running) ambient = now;
      const t = freezeOverride ?? (frozen ?? ambient);
      const it = (x: Item) => x;
      const srv = (s: (typeof E.serversLeft)[number]) => ({
        box: { x: s.box.get("x"), y: s.box.get("y"), scale: s.box.get("scale"), opacity: s.box.get("opacity") },
        img: { x: s.img.get("x"), y: s.img.get("y"), scale: s.img.get("scale"), scaleX: s.img.get("scaleX"), opacity: s.img.get("opacity") },
      });
      const { isReturning: ret } = props.current;
      return {
        t,
        halo: { y: E.halo.get("y"), opacity: E.halo.get("opacity"), blur: E.halo.get("blur") },
        sun: { y: E.sun.get("y"), opacity: E.sun.get("opacity"), blur: E.sun.get("blur") },
        mountainsLeft: { x: it(E.mountainsLeft).get("x"), y: E.mountainsLeft.get("y"), opacity: E.mountainsLeft.get("opacity") },
        mountainsRight: { x: E.mountainsRight.get("x"), y: E.mountainsRight.get("y"), opacity: E.mountainsRight.get("opacity") },
        floor: { opacity: E.floor.get("opacity") },
        lines: { opacity: E.lines.get("opacity") },
        palms: PALMS.map((p, i) => ({
          y: E.palms[i].get("y"),
          rotate: E.palms[i].get("rotate"),
          opacity: E.palms[i].get("opacity"),
          sway: palmSway(p.flip, ret ? p.delay * 0.5 : p.delay, t),
        })),
        serversLeft: E.serversLeft.map(srv),
        serversRight: E.serversRight.map(srv),
        ferrari: { x: E.ferrari.get("x"), y: E.ferrari.get("y"), scale: E.ferrari.get("scale"), opacity: E.ferrari.get("opacity") },
      };
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // 60 fps is plenty for this scene (skip every other vsync on 120 Hz
      // screens); 30 when the GPU is emulated on the CPU
      if (now - last < minFrameMs && freezeOverride === null) return;
      last = now;
      if (!ready) return;
      const v = videoRef.current;
      if (v && videoDirty) {
        gl.setVideo(v);
        videoDirty = v.readyState < 2;
        videoChanged = true;
      }
      // nothing moved (e.g. the scene has left for MateffyOS): skip the GPU work
      const st = state();
      const sig = JSON.stringify(st);
      if (sig === lastSig && !videoChanged && freezeOverride === null) return;
      lastSig = sig;
      videoChanged = false;
      gl.render(st);
      if (!readyFired) {
        readyFired = true;
        onReady?.();
      }
    };
    let readyFired = false;
    let lastSig = "";
    let videoChanged = false;

    // video frames → texture
    const v = videoRef.current!;
    const onFrame = () => {
      videoDirty = true;
      if ("requestVideoFrameCallback" in v) (v as HTMLVideoElement & { requestVideoFrameCallback: (cb: () => void) => number }).requestVideoFrameCallback(onFrame);
    };
    if ("requestVideoFrameCallback" in v) onFrame();
    const onTime = () => (videoDirty = true);
    for (const e of ["loadeddata", "seeked", "timeupdate", "playing"]) v.addEventListener(e, onTime);

    // size
    let pending: Promise<void> = Promise.resolve();
    const measure = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = software ? 1 : Math.min(3, window.devicePixelRatio || 1);
      pending = pending.then(() => gl.resize(w, h, dpr)).then(() => {
        if (alive && gl.ready) {
          ready = true;
          setCanDraw(true);
        }
        videoDirty = true;
      });
    };
    let resizeTimer = 0;
    let started = false;
    const ro = new ResizeObserver(() => {
      if (!started) return; // the first size is taken once the shaders and pictures are ready
      window.clearTimeout(resizeTimer);
      // first size right away, later ones once the window settles
      resizeTimer = window.setTimeout(measure, ready ? 120 : 0);
    });
    ro.observe(canvas);
    void gl
      .compiled()
      .then(() => gl.loadImages(serverUrl))
      .then(() => {
        started = true;
        measure();
      })
      .catch((e) => {
        console.warn("WebGL scene unavailable, using the SVG scene", e);
        onUnsupported();
      });
    raf = requestAnimationFrame(frame);

    // Test hook (visual regression): freeze the idle motion at time t and
    // resolve once that frame is on screen.
    const w = window as unknown as { __sceneFreeze?: (t: number) => Promise<void>; __sceneGL?: SceneGL };
    if (new URLSearchParams(location.search).has("scenedebug")) {
      w.__sceneGL = gl;
      (window as unknown as { __sceneState: () => SceneState }).__sceneState = state;
    }
    w.__sceneFreeze = async (t: number) => {
      freezeOverride = t;
      await pending;
      while (!ready) await new Promise((r) => setTimeout(r, 50));
      if (v && !v.ended) await new Promise((r) => v.addEventListener("ended", r, { once: true }));
      videoDirty = true;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await new Promise((r) => requestAnimationFrame(r));
    };

    // pause / resume the ambient clock with the scene
    const unsub = { fn: () => undefined as void };
    const pauseCheck = window.setInterval(() => {
      if (reduced) return;
      if (props.current.isExiting && frozen === null) frozen = ambient;
      else if (!props.current.isExiting && frozen !== null) frozen = null;
    }, 50);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.clearInterval(pauseCheck);
      for (const e of ["loadeddata", "seeked", "timeupdate", "playing"]) v.removeEventListener(e, onTime);
      unsub.fn();
      delete w.__sceneFreeze;
      gl.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── server hover (whileHover on the pictures) ──
  const hovered = useRef<string | null>(null);
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const r = canvas.getBoundingClientRect();
    const key = serverAt(e.clientX - r.left, e.clientY - r.top, r.width, r.height, E);
    setHover(key);
  };
  const setHover = (key: string | null) => {
    if (key === hovered.current) return;
    const { isExiting: ex, serversAnimated: done } = props.current;
    const prev = hovered.current;
    hovered.current = key;
    if (prev) {
      const [side, i] = prev.split("-");
      const it = (side === "left" ? E.serversLeft : E.serversRight)[Number(i)];
      const base = it.img.last?.x;
      if (base !== undefined) it.img.to("x", base, it.transition);
    }
    if (key && !ex && done.has(key)) {
      const [side, i] = key.split("-");
      const defs = side === "left" ? SERVERS_LEFT : SERVERS_RIGHT;
      const it = (side === "left" ? E.serversLeft : E.serversRight)[Number(i)];
      const sv = defs[Number(i)];
      it.img.to("x", sv.x + (side === "left" ? -1 : 1) * sv.hoverOffset, it.transition);
    }
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block"
        aria-hidden
        onPointerMove={onPointerMove}
        onPointerLeave={() => setHover(null)}
      />
      {/* the Ferrari's frames come from this (invisible) video */}
      <video
        ref={videoRef}
        src={ferrariUrl}
        muted
        playsInline
        preload="auto"
        aria-hidden
        tabIndex={-1}
        className="absolute pointer-events-none"
        style={{ width: 2, height: 2, opacity: 0, left: 0, top: 0 }}
      />
    </>
  );
};

function createItems() {
  const server = (sv: ServerDef, side: "left" | "right") => ({
    box: new Item({ x: sv.x + (side === "left" ? -90 : 90) * sv.scale, y: sv.y, scale: sv.scale, scaleY: 0.75, opacity: 0 }),
    img: new Item(side === "left" ? { x: sv.x - 90, y: sv.y, scale: sv.scale, opacity: 0 } : { x: sv.x + 90 * sv.scale, y: sv.y, scale: sv.scale, opacity: 0 }),
    transition: {} as Tr,
  });
  return {
    halo: new Item({ y: 150, opacity: 0, blur: 20 }),
    sun: new Item({ y: 150, opacity: 0, blur: 20 }),
    mountainsLeft: new Item({ opacity: 0, x: -150, y: 50 }),
    mountainsRight: new Item({ opacity: 0, x: 150, y: 50 }),
    floor: new Item({ opacity: 0 }),
    lines: new Item({ opacity: 0 }),
    palms: PALMS.map((p) => new Item({ opacity: 0, y: 100, rotate: p.flip ? 15 : -15 })),
    serversLeft: SERVERS_LEFT.map((s) => server(s, "left")),
    serversRight: SERVERS_RIGHT.map((s) => server(s, "right")),
    ferrari: new Item({ scale: 0.05, opacity: 0, y: -30, x: -15 }),
  };
}

/** Which server picture is under the pointer (topmost first), like DOM hit testing */
function serverAt(px: number, py: number, w: number, h: number, E: ReturnType<typeof createItems>) {
  const s = Math.max(w / 1200, h / 900);
  const ox = (w - 1200 * s) / 2;
  const oy = (h - 900 * s) / 2;
  const x = (px - ox) / s;
  const y = (py - oy) / s;
  const walls = [
    ["right", E.serversRight, 600, 200],
    ["left", E.serversLeft, -120, 200],
  ] as const;
  for (const [side, items, fx, fy] of walls) {
    // paint order is index 12 … 0, so index 0 is on top; boxes cover their image too
    for (let i = 0; i < items.length; i++) {
      for (const part of ["img", "box"] as const) {
        const it = items[i][part];
        if (it.get("opacity") <= 0) continue;
        const sx = Math.abs(it.get("scale") * (part === "img" ? it.get("scaleX") : 1));
        const sy = it.get("scale") * (part === "box" ? it.get("scaleY") : 1);
        const cx = fx + it.get("x") + 157.5;
        const cy = fy + it.get("y") + 323.5;
        if (Math.abs(x - cx) <= 157.5 * sx && Math.abs(y - cy) <= 323.5 * sy) return part === "img" ? `${side}-${i}` : null;
      }
    }
  }
  return null;
}
