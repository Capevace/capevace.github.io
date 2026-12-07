// Shared kit for the per-project art shown in Retro OS windows.
//
// Every featured project has its own art component (one file each). They
// render inside the window's 2:1 preview pane (~384×192 CSS px on desktop,
// full width on phones) and in the explorer's 16:9 details pane.
//
// Performance contract (the site must idle at ~0% CPU):
// - Animations may only run while `active` is true. By default that's whenever
//   the art is on screen (continuous loop); with the "hover" setting only while
//   the pointer is over / focus is inside its window. Otherwise the art rests
//   on a still frame.
// - No rAF loops or timers outside those periods; no SVG filters on animated
//   parts; prefer CSS/WAAPI transform + opacity animations.
import { useEffect, useRef, useState } from "react";

export interface ArtProps {
  /** Animate now (intro after first becoming visible, or window hovered/focused) */
  active: boolean;
  /** 2 for the window preview, 16/9 for the explorer details pane */
  aspect: number;
}

// ── Global "animations" setting ─────────────────────────────────────────────
// "on" (default): every art piece loops continuously while it's on screen.
// "hover": art only animates while its window is hovered or focused.
// Saved in localStorage; the toggle lives at the top of /projects.

export type ArtMotion = "on" | "hover";
const STORAGE_KEY = "mateffy:art-motion";
const listeners = new Set<(m: ArtMotion) => void>();
let current: ArtMotion | null = null;

export function getArtMotion(): ArtMotion {
  if (current) return current;
  try {
    current = localStorage.getItem(STORAGE_KEY) === "hover" ? "hover" : "on";
  } catch {
    current = "on";
  }
  return current;
}

export function setArtMotion(m: ArtMotion) {
  current = m;
  try {
    localStorage.setItem(STORAGE_KEY, m);
  } catch {
    /* private mode: keep it for this visit */
  }
  listeners.forEach((l) => l(m));
}

/** Current setting; "on" during SSR and the first render, then the saved value */
export function useArtMotion(): [ArtMotion, (m: ArtMotion) => void] {
  const [m, setM] = useState<ArtMotion>("on");
  useEffect(() => {
    setM(getArtMotion());
    listeners.add(setM);
    return () => {
      listeners.delete(setM);
    };
  }, []);
  return [m, setArtMotion];
}

/**
 * Tracks when an art piece should animate. With motion "on": whenever it is
 * on screen (it stops when scrolled away). With "hover": only while its window
 * is hovered or has focus. Never with prefers-reduced-motion.
 */
export function useArtActivity<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  const [hover, setHover] = useState(false);
  const [motion] = useArtMotion();
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReduced(true);
      return;
    }

    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);

    const host = (el.closest(".os-window") as HTMLElement | null) ?? el;
    const on = () => setHover(true);
    const off = () => setHover(false);
    const focusOut = (e: FocusEvent) => {
      if (!host.contains(e.relatedTarget as Node)) setHover(false);
    };
    host.addEventListener("pointerenter", on);
    host.addEventListener("pointerleave", off);
    host.addEventListener("focusin", on);
    host.addEventListener("focusout", focusOut);
    return () => {
      io.disconnect();
      host.removeEventListener("pointerenter", on);
      host.removeEventListener("pointerleave", off);
      host.removeEventListener("focusin", on);
      host.removeEventListener("focusout", focusOut);
    };
  }, []);

  const active = !reduced && (motion === "on" ? visible || hover : hover);
  return { ref, active };
}

// ── Art clock ───────────────────────────────────────────────────────────────
// Looping art would otherwise make the browser repaint at display refresh
// rate (120Hz on ProMotion screens: ~180% CPU with three pieces on screen).
// While a piece is active, every CSS/WAAPI animation inside it is paused and
// stepped from one shared ~30fps timer instead, cutting the repaint work to a
// quarter. JS-driven parts of a piece (its own timers) are unaffected.

const ART_FPS = 20;
const clocked = new Set<HTMLElement>();
let artTimer = 0;
let lastTick = 0;

function artTick() {
  const now = performance.now();
  const dt = Math.min(100, now - lastTick);
  lastTick = now;
  clocked.forEach((root) => {
    for (const a of root.getAnimations({ subtree: true })) {
      if (a.playState === "running") a.pause();
      if (a.playState === "finished") continue;
      a.currentTime = ((a.currentTime as number | null) ?? 0) + dt;
    }
  });
  artTimer = clocked.size ? window.setTimeout(artTick, 1000 / ART_FPS) : 0;
}

/** Step the animations inside `ref` at ART_FPS while `active` */
export function useArtClock(ref: React.RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !active) return;
    clocked.add(el);
    if (!artTimer) {
      lastTick = performance.now();
      artTimer = window.setTimeout(artTick, 1000 / ART_FPS);
    }
    return () => {
      clocked.delete(el);
    };
  }, [ref, active]);
}
