import type { Page } from "@playwright/test";

/** Scene time the idle animations are frozen at for screenshots */
export const FREEZE_AT = 12_345;

/**
 * Wait for the home intro to finish, then stop every idle animation at the
 * same moment (grid lines, sun halo, palms) once the Ferrari has stopped,
 * so two renders of the scene can be compared pixel by pixel.
 */
export async function freezeHome(page: Page) {
  await page.waitForTimeout(11_000); // entrance incl. Macintosh power-on ends at ~7s
  await page.evaluate(async (t) => {
    const w = window as unknown as { __sceneFreeze?: (t: number) => Promise<void> | void };
    if (w.__sceneFreeze) return w.__sceneFreeze(t);
    // Original scene: stop the ambient clock (it re-schedules itself with
    // setTimeout) and seek all paused idle animations to the same time.
    window.setTimeout = (() => 0) as unknown as typeof window.setTimeout;
    // let an already scheduled clock tick run (it would overwrite the times below)
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
      await new Promise((r) => queueMicrotask(() => r(null)));
      await new Promise((r) => { const t0 = performance.now(); const spin = () => (performance.now() - t0 > 120 ? r(null) : requestAnimationFrame(spin)); spin(); });
    for (const a of document.getAnimations()) {
      a.pause();
      a.currentTime = t;
    }
    // The Ferrari plays once and then holds its last frame (seeking there
    // instead shows the wrong frame in Chrome); just make sure it has ended.
    const v = document.querySelector("video.ferrari") as HTMLVideoElement | null;
    if (v && !v.ended) await new Promise((r) => v.addEventListener("ended", r, { once: true }));
  }, FREEZE_AT);
  // let the frozen frame reach the screen
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForTimeout(300);
}
