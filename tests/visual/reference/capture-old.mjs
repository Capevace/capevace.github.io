// Builds the visual goldens from the ORIGINAL scene (the SVG + CSS-filter
// version, served from an old build, e.g. `git worktree` of the commit before
// the WebGL scene): two screenshots per size with its CRT filter switched off,
//   scene-*.png  the landscape alone
//   top-*.png    the Macintosh, film grain and page UI on transparent ground
// then crt.py applies the CRT bulge as designed (centred, 0.12 × width / height,
// red ×1.09, blue ×0.91, saturate 1.18) and composites top over scene.
//
// Why not screenshot the old page as is: Chrome sized that SVG filter from the
// Macintosh's nested SVGs (in their viewBox units), so in Chrome the bulge's
// centre drifted towards the Macintosh and changed with the window size;
// Safari drew it centred. The goldens use the design, i.e. Safari's version.
//
//   node tests/visual/reference/capture-old.mjs http://localhost:4180 <outdir>
import { chromium } from "@playwright/test";
import fs from "node:fs";

const [base = "http://localhost:4180", out = "tests/visual/reference/out"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
export const SIZES = [
  { name: "desktop-1440", width: 1440, height: 900, dpr: 1 },
  { name: "desktop-1920", width: 1920, height: 1080, dpr: 1 },
  { name: "laptop-1280-hidpi", width: 1280, height: 800, dpr: 2 },
  { name: "tablet-820", width: 820, height: 1180, dpr: 1 },
  { name: "phone-412", width: 412, height: 915, dpr: 1 },
  { name: "phone-375", width: 375, height: 667, dpr: 1 },
];

const browser = await chromium.launch();
await Promise.all(
  SIZES.map(async (s) => {
    const ctx = await browser.newContext({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: s.dpr });
    const page = await ctx.newPage();
    await page.route(/plausible\./, (r) => r.abort());
    await page.goto(base + "/", { waitUntil: "commit" });
    await page.waitForTimeout(11_000);
    // same freeze as tests/visual/freeze.ts for the original scene
    await page.evaluate(async () => {
      window.setTimeout = () => 0;
      // let an already scheduled clock tick run (it would overwrite the times below)
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
      await new Promise((r) => queueMicrotask(() => r(null)));
      await new Promise((r) => { const t0 = performance.now(); const spin = () => (performance.now() - t0 > 120 ? r(null) : requestAnimationFrame(spin)); spin(); });
      for (const a of document.getAnimations()) {
        a.pause();
        a.currentTime = 12345;
      }
      const v = document.querySelector("video.ferrari");
      if (v && !v.ended) await new Promise((r) => v.addEventListener("ended", r, { once: true }));
    });
    await page.evaluate(() => {
      const box = document.querySelector('[style*="crt-barrel"]');
      box.style.filter = "none";
      const mac = document.querySelector(".retro-mac");
      const macFo = mac.closest("foreignObject");
      const macG = macFo.parentElement; // <g transform={macTransform}>
      const grain = [...box.children].find((c) => (c.getAttribute("style") || "").includes("feTurbulence"));
      const sceneRoot = box.closest(".w-full.h-full").parentElement; // RetroScene's motion.div
      const app = sceneRoot.parentElement;
      // everything that is not the landscape
      const top = [macG, grain, ...[...app.children].filter((c) => c !== sceneRoot && c.tagName !== "AUDIO"), document.querySelector(".crt-glass")];
      window.__layers = { box, top, macG, grain, sceneRoot, app };
    });
    const set = (mode) =>
      page.evaluate((mode) => {
        const { box, top, macG, grain, app } = window.__layers;
        const show = (el, on) => el && (el.style.visibility = on ? "" : "hidden");
        for (const el of top) show(el, mode === "top");
        // landscape parts: every child of the filtered box, and the svg's other children
        for (const c of box.children) if (c !== grain) show(c, mode === "scene" || c.contains(macG));
        for (const c of macG.parentElement.children) if (c !== macG) show(c, mode === "scene");
        const bg = mode === "top" ? "transparent" : "";
        for (const el of [document.documentElement, document.body, app, box]) el.style.background = bg;
      }, mode);
    await set("scene");
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${out}/scene-${s.name}.png` });
    await set("top");
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${out}/top-${s.name}.png`, omitBackground: true });
    await ctx.close();
  }),
);
await browser.close();
