// Ambient clock for the scene's endless idle motion (grid lines, sun pulse,
// palm sway).
//
// These are Web Animations, but they are kept paused and advanced here at a
// capped frame rate instead of letting the browser play them. A free-running
// animation makes Chrome produce a new composited frame on every display
// refresh (120/s on ProMotion screens), and for this page — several
// full-screen layers plus the filtered logo — that alone cost ~45% CPU.
// Stepping at AMBIENT_FPS cuts that cost to a quarter while the motion stays
// slow and smooth enough to look identical.
//
// One-off entrance/exit animations (framer-motion) are not affected.

export const AMBIENT_FPS = 30;

const running = new Set<Animation>();
let timer = 0;

// A timer, not a rAF loop: requesting a frame on every vsync keeps Chrome's
// whole frame pipeline busy at 120Hz even when nothing changes. Timers are
// throttled in background tabs anyway.
const tick = () => {
  timer = running.size ? window.setTimeout(tick, 1000 / AMBIENT_FPS) : 0;
  const now = document.timeline.currentTime as number;
  running.forEach((a) => {
    a.currentTime = now;
  });
};
const start = () => {
  if (!timer) timer = window.setTimeout(tick, 0);
};

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Take over an animation: it stays paused and is stepped by the clock. */
export function ambient(anim: Animation): Animation {
  anim.pause();
  // Start at "now" so negative delays (phase offsets) keep working.
  anim.currentTime = document.timeline.currentTime as number;
  if (!reducedMotion()) {
    running.add(anim);
    start();
  }
  return anim;
}

/** Freeze or resume an ambient animation (e.g. while the scene is hidden). */
export function setAmbientPaused(anim: Animation, paused: boolean) {
  if (paused || reducedMotion()) running.delete(anim);
  else {
    running.add(anim);
    start();
  }
}

export function stopAmbient(anim: Animation) {
  running.delete(anim);
  anim.cancel();
}
