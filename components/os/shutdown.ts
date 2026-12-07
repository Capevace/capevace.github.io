// Start → Shut down: "MateffyOS is shutting down…", then the black screen with
// the orange "It's now safe to turn off your computer." Any click or key
// "turns it back on" and goes home. Plain DOM, so nothing loads or renders
// until someone actually shuts down.
import "./shutdown.css";

let busy = false;

export function shutDown(goHome: () => void) {
  if (busy) return;
  busy = true;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = document.createElement("div");
  el.className = "sd-screen sd-wait";
  el.setAttribute("role", "alertdialog");
  el.setAttribute("aria-live", "assertive");
  el.innerHTML = `<div class="sd-box"><p class="sd-wait-text">MateffyOS is shutting down…</p><div class="sd-bar"><span></span></div></div>`;
  document.body.appendChild(el);
  // keep focus off the desktop underneath
  (document.activeElement as HTMLElement | null)?.blur?.();

  let ready = false;
  const safe = window.setTimeout(
    () => {
      el.className = "sd-screen sd-safe";
      el.innerHTML = `<p class="sd-safe-text">It's now safe to turn off<br />your computer.</p><p class="sd-hint">Click or press any key to turn it back on</p>`;
      el.tabIndex = -1;
      el.focus({ preventScroll: true });
      // ignore the click that opened the menu / double taps
      window.setTimeout(() => (ready = true), 400);
    },
    reduced ? 300 : 1600,
  );

  const wake = (e: Event) => {
    if (!ready) return;
    e.preventDefault();
    e.stopPropagation();
    off();
    goHome();
    if (reduced) return done();
    el.classList.add("sd-out");
    window.setTimeout(done, 450);
  };
  const done = () => {
    el.remove();
    busy = false;
  };
  const off = () => {
    window.clearTimeout(safe);
    window.removeEventListener("pointerdown", wake, true);
    window.removeEventListener("keydown", wake, true);
  };
  window.addEventListener("pointerdown", wake, true);
  window.addEventListener("keydown", wake, true);
}
