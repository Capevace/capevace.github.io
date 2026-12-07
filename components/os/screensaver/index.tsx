// MateffyOS screensaver: the classic 3D Pipes, off by default, switched on in
// the Start menu ("Screensaver: Pipes", saved in localStorage).
//
// Idle detection costs nothing while waiting: passive input listeners only
// write a timestamp, and a single setTimeout checks it when it fires (and
// re-arms itself for the remaining time if there was activity meanwhile).
// No rAF, no interval. When the screensaver is off, nothing is registered.
//
// Activity inside a program's iframe never reaches this document, so while an
// iframe has focus the desktop counts as busy and the screensaver waits.
//
// The animation (three.js) is its own chunk, loaded only when it starts.
//
// Testing hook: `?screensaver=5` in the URL shortens the idle time to 5 s.
import React, { Suspense, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { reducedMotion } from "../anim";
import type { MenuEntry } from "../wm";

const KEY = "mateffyos.screensaver";
const IDLE_MS = (() => {
  try {
    const s = Number(new URLSearchParams(location.search).get("screensaver"));
    if (s > 0) return s * 1000;
  } catch {
    /* no location (SSR) */
  }
  return 60_000;
})();

// ── store ──
type State = { enabled: boolean; running: null | { preview: boolean } };
let state: State = {
  enabled: (() => {
    try {
      return localStorage.getItem(KEY) === "pipes";
    } catch {
      return false;
    }
  })(),
  running: null,
};
const subs = new Set<() => void>();
const set = (s: Partial<State>) => {
  state = { ...state, ...s };
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f));
const get = () => state;

export function setScreensaver(on: boolean) {
  try {
    if (on) localStorage.setItem(KEY, "pipes");
    else localStorage.removeItem(KEY);
  } catch {
    /* storage blocked: the choice lasts for this visit */
  }
  set({ enabled: on });
}
export const previewScreensaver = () => set({ running: { preview: true } });
const stop = () => set({ running: null });

/** Start menu entries: the on/off check item and a preview */
export const screensaverEntries = (): MenuEntry[] => [
  { kind: "check", label: "Screensaver: Pipes", checked: state.enabled, onSelect: () => setScreensaver(!state.enabled) },
  { kind: "item", label: "Preview screensaver", icon: "computer", onSelect: previewScreensaver },
];

const Overlay = React.lazy(() => import("./Overlay"));

/** If the chunk can't load (offline), quietly give up */
class Quiet extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: unknown) {
    console.warn("MateffyOS screensaver failed to load", e);
    stop();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const ACTIVITY = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"] as const;

/** Mounted while the desktop is shown: idle timer + the overlay */
export const Screensaver: React.FC = () => {
  const { enabled, running } = useSyncExternalStore(subscribe, get, get);

  useEffect(() => {
    if (!enabled || running || reducedMotion()) return;
    let last = performance.now();
    let timer = 0;
    const seen = () => {
      last = performance.now();
    };
    const arm = (ms: number) => {
      timer = window.setTimeout(check, ms);
    };
    const check = () => {
      const idle = performance.now() - last;
      if (idle < IDLE_MS) return arm(IDLE_MS - idle);
      // hidden tab, or a program's iframe has focus (its input never reaches us)
      const inFrame = !document.hasFocus() && document.activeElement?.tagName === "IFRAME";
      if (document.hidden || inFrame) return (seen(), arm(IDLE_MS));
      set({ running: { preview: false } });
    };
    const opts = { capture: true, passive: true } as const;
    ACTIVITY.forEach((t) => window.addEventListener(t, seen, opts));
    arm(IDLE_MS);
    return () => {
      clearTimeout(timer);
      ACTIVITY.forEach((t) => window.removeEventListener(t, seen, opts));
    };
  }, [enabled, running]);

  // leaving the desktop ends it
  useEffect(() => stop, []);

  if (!running) return null;
  return createPortal(
    <Quiet>
      <Suspense fallback={null}>
        <Overlay slow={running.preview && reducedMotion()} grace={running.preview ? 400 : 0} onDone={stop} />
      </Suspense>
    </Quiet>,
    document.body,
  );
};
