// Fullscreen screensaver layer (lazy chunk, together with three.js).
// Fades in, runs the pipes, and ends on any real input: a key, a click, a
// touch, a wheel or a mouse move of more than a few pixels. The input that
// wakes it is swallowed, so it doesn't click or type into the desktop below.
import React, { useEffect, useRef } from "react";
import { startPipes } from "./pipes";

const MOVE_PX = 6;

const Overlay: React.FC<{ slow: boolean; grace: number; onDone: () => void }> = ({ slow, grace, onDone }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current!;
    // a fresh canvas per run: the old one's context is force-lost on stop
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%";
    el.append(canvas);
    let stopPipes: (() => void) | null = null;
    try {
      stopPipes = startPipes(canvas, { slow });
    } catch (e) {
      console.warn("MateffyOS screensaver: no WebGL", e);
      canvas.remove();
      onDone();
      return;
    }
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease-out", fill: "both" });

    const t0 = performance.now();
    let origin: { x: number; y: number } | null = null;
    let done = false;
    const swallow = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const finish = () => {
      if (done) return;
      done = true;
      stopPipes?.();
      stopPipes = null;
      // the click (and mouseup) that follows a waking press must not land below
      window.addEventListener("click", swallow, true);
      window.addEventListener("mouseup", swallow, true);
      window.setTimeout(() => {
        window.removeEventListener("click", swallow, true);
        window.removeEventListener("mouseup", swallow, true);
      }, 600);
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: "ease-in", fill: "both" }).finished.then(
        onDone,
        onDone,
      );
    };
    const wake = (e: Event) => {
      if (e.type === "pointermove") {
        const p = e as PointerEvent;
        if (!origin) origin = { x: p.clientX, y: p.clientY };
        if (Math.hypot(p.clientX - origin.x, p.clientY - origin.y) < MOVE_PX) return;
      } else {
        swallow(e);
      }
      if (performance.now() - t0 < grace) return;
      finish();
    };
    const types = ["pointermove", "pointerdown", "mousedown", "keydown", "wheel", "touchstart"];
    types.forEach((t) => window.addEventListener(t, wake, { capture: true, passive: false }));
    return () => {
      types.forEach((t) => window.removeEventListener(t, wake, { capture: true }));
      stopPipes?.(); // (the click swallowers remove themselves after 600 ms)
      canvas.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, zIndex: 1000, background: "#000", opacity: 0, cursor: "none" }}
    />
  );
};

export default Overlay;
