// What the Task Manager measures. Everything here runs only while its window
// is mounted and the tab is visible: a rAF loop counts frames, a 1 Hz timer
// turns the counts into a sample, and both stop on unmount / document.hidden.
import { useEffect, useRef, useState } from "react";

/** Points kept per graph (one per second) */
export const HISTORY = 60;

type Mem = { usedJSHeapSize: number; totalJSHeapSize: number; jsHeapSizeLimit: number };
const memory = () => (performance as Performance & { memory?: Mem }).memory ?? null;

export const LONGTASKS =
  typeof PerformanceObserver !== "undefined" && (PerformanceObserver.supportedEntryTypes ?? []).includes("longtask");

export type Sample = {
  /** frames per second seen by requestAnimationFrame over the last second */
  fps: number;
  /** share of the last second the main thread was blocked (0–100), estimated */
  cpu: number;
  /** frames that came later than 1.5× the usual frame interval */
  dropped: number;
  heap: { used: number; total: number; limit: number } | null;
  dom: number;
  requests: number;
  /** bytes over the wire (transferSize; 0 for cache hits / opaque cross-origin) */
  bytes: number;
  /** decoded body bytes of everything loaded */
  decoded: number;
  /** long tasks since the window opened (null: not supported) */
  longTasks: number | null;
  longTaskMs: number;
  uptime: number;
};

export type History = { fps: number[]; cpu: number[]; heap: number[]; dom: number[] };

export function resourceTotals() {
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  const res = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
  let bytes = nav?.transferSize ?? 0;
  let decoded = nav?.decodedBodySize ?? 0;
  for (const r of res) {
    bytes += r.transferSize || 0;
    decoded += r.decodedBodySize || 0;
  }
  return { requests: res.length + (nav ? 1 : 0), bytes, decoded };
}

/** Sample once a second while mounted and visible; `onTick` runs after each sample */
export function useProbe(onTick?: (s: Sample, h: History) => void) {
  const [sample, setSample] = useState<Sample | null>(null);
  const hist = useRef<History>({ fps: [], cpu: [], heap: [], dom: [] });
  const tickRef = useRef(onTick);
  tickRef.current = onTick;

  useEffect(() => {
    let raf = 0;
    let timer = 0;
    let frames = 0;
    let last = 0;
    let excess = 0;
    let dropped = 0;
    let windowStart = 0;
    let longCount = 0;
    let longMs = 0;
    let longWindow = 0;
    // typical frame interval, learnt from the display (60/120/144 Hz)
    let interval = 1000 / 60;

    const frame = (t: number) => {
      if (last) {
        const d = t - last;
        if (d < interval * 1.25) interval = interval * 0.95 + d * 0.05;
        else if (d > interval * 1.5) {
          excess += d - interval;
          dropped++;
        }
      }
      last = t;
      frames++;
      raf = requestAnimationFrame(frame);
    };

    let obs: PerformanceObserver | null = null;
    if (LONGTASKS) {
      obs = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          longCount++;
          longMs += e.duration;
          longWindow += e.duration;
        }
      });
      obs.observe({ type: "longtask" });
    }

    const tick = () => {
      const now = performance.now();
      const span = Math.max(1, now - windowStart);
      const fps = (frames * 1000) / span;
      // Busy time is what we can see: long tasks (>50 ms) and the time frames
      // arrived late. The two overlap, so take the larger, not the sum.
      const cpu = Math.min(100, (Math.max(excess, longWindow) / span) * 100);
      const m = memory();
      const tot = resourceTotals();
      const s: Sample = {
        fps,
        cpu,
        dropped,
        heap: m ? { used: m.usedJSHeapSize, total: m.totalJSHeapSize, limit: m.jsHeapSizeLimit } : null,
        dom: document.getElementsByTagName("*").length,
        ...tot,
        longTasks: LONGTASKS ? longCount : null,
        longTaskMs: longMs,
        uptime: now,
      };
      const h = hist.current;
      const push = (a: number[], v: number) => {
        a.push(v);
        if (a.length > HISTORY) a.shift();
      };
      push(h.fps, fps);
      push(h.cpu, cpu);
      push(h.heap, s.heap ? s.heap.used : 0);
      push(h.dom, s.dom);
      frames = 0;
      excess = 0;
      dropped = 0;
      longWindow = 0;
      windowStart = now;
      setSample(s);
      tickRef.current?.(s, h);
    };

    const start = () => {
      if (raf || document.hidden) return;
      frames = 0;
      excess = 0;
      dropped = 0;
      last = 0;
      longWindow = 0;
      windowStart = performance.now();
      raf = requestAnimationFrame(frame);
      timer = window.setInterval(tick, 1000);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      clearInterval(timer);
      raf = 0;
      timer = 0;
    };
    const onVis = () => (document.hidden ? stop() : start());

    start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop();
      obs?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return { sample, history: hist };
}

export function fmtBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(1)} GB`;
}

export function fmtUptime(ms: number) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
