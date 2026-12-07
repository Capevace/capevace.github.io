// Window animations for the MateffyOS desktop. Everything here is plain Web
// Animations API on transform/opacity, so the browser runs it on the
// compositor: it keeps going smoothly even while React mounts the next page
// on the main thread, and nothing is left running once it has finished.

export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Effective scale an element is rendered at (CSS zoom/transforms; 1 today) */
export const zoomOf = (el: HTMLElement) => {
  const w = el.offsetWidth;
  return w ? el.getBoundingClientRect().width / w : 1;
};

/** Transform (origin top left) that maps `el`'s box onto `to` */
export function rectTransform(el: HTMLElement, to: DOMRect) {
  const from = el.getBoundingClientRect();
  const z = zoomOf(el);
  const sx = Math.max(0.02, to.width / from.width);
  const sy = Math.max(0.01, to.height / from.height);
  return `translate(${(to.left - from.left) / z}px, ${(to.top - from.top) / z}px) scale(${sx}, ${sy})`;
}

/** Cancel every WAAPI animation this module put on `el` */
export function stopAnims(el: Element) {
  for (const a of el.getAnimations()) if (a.id === "os") a.cancel();
}

// ── Spring easing ───────────────────────────────────────────────────────────
// A damped spring (slight overshoot) sampled into a CSS linear() easing, so
// the "restore" pop is a real spring but still runs on the compositor.

let SPRING: { easing: string; duration: number } | null = null;
export function spring() {
  if (SPRING) return SPRING;
  const k = 320;
  const c = 2 * 0.78 * Math.sqrt(k); // damping ratio 0.78: ~2% overshoot
  const dt = 1 / 1000;
  const xs: number[] = [];
  let x = 0;
  let v = 0;
  for (let t = 0; t < 1.2; t += dt) {
    const a = -k * (x - 1) - c * v;
    v += a * dt;
    x += v * dt;
    xs.push(x);
    if (t > 0.15 && Math.abs(x - 1) < 0.004 && Math.abs(v) < 0.05) break;
  }
  const n = 36;
  const pts = Array.from({ length: n + 1 }, (_, i) =>
    i === n ? "1" : xs[Math.round((i / n) * (xs.length - 1))].toFixed(4),
  );
  const ok = typeof CSS !== "undefined" && CSS.supports?.("animation-timing-function", "linear(0, 1)");
  SPRING = ok
    ? { easing: `linear(${pts.join(", ")})`, duration: Math.round(xs.length) }
    : { easing: "cubic-bezier(0.2, 1.12, 0.35, 1)", duration: 420 };
  return SPRING;
}

const EASE_IN = "cubic-bezier(0.55, 0, 0.8, 0.25)";

/**
 * Minimize: the window shrinks into `to` (its taskbar button) and fades at
 * the very end. Holds the end state (fill: forwards) until the caller hides
 * the window and calls stopAnims.
 */
export function animateTo(el: HTMLElement, to: DOMRect, delay = 0, duration = 300) {
  stopAnims(el);
  if (reducedMotion()) {
    return el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, delay, fill: "forwards", id: "os" });
  }
  return el.animate(
    [
      { transform: "none", opacity: 1 },
      { opacity: 1, offset: 0.6 },
      { transform: rectTransform(el, to), opacity: 0 },
    ],
    { duration, delay, easing: EASE_IN, fill: "forwards", id: "os" },
  );
}

/** Restore: the window springs out of `from` (its taskbar button) */
export function animateFrom(el: HTMLElement, from: DOMRect | null, delay = 0) {
  stopAnims(el);
  if (reducedMotion() || !from) {
    return [el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay, fill: "backwards", id: "os" })];
  }
  const s = spring();
  return [
    el.animate([{ transform: rectTransform(el, from) }, { transform: "none" }], {
      duration: s.duration,
      delay,
      easing: s.easing,
      fill: "backwards",
      id: "os",
    }),
    el.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 150,
      delay,
      easing: "ease-out",
      fill: "backwards",
      id: "os",
    }),
  ];
}

export const finished = (anims: Animation[]) =>
  Promise.all(anims.map((a) => a.finished.catch(() => undefined))).then(() => undefined);

/** Is any meaningful part of `el` inside the scroller's visible band? */
export function inView(el: HTMLElement, margin = 40) {
  const r = el.getBoundingClientRect();
  if (!r.height) return false;
  return r.bottom > 150 + margin && r.top < window.innerHeight - 60 - margin;
}
