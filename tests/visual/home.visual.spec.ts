import { test, expect } from "@playwright/test";
import { freezeHome } from "./freeze";

// The settled home scene at several screen sizes must look like the goldens.
// Small tolerance only for antialiasing / resampling differences.
const SIZES = [
  { name: "desktop-1440", width: 1440, height: 900, dpr: 1 },
  { name: "desktop-1920", width: 1920, height: 1080, dpr: 1 },
  { name: "laptop-1280-hidpi", width: 1280, height: 800, dpr: 2 },
  { name: "tablet-820", width: 820, height: 1180, dpr: 1 },
  { name: "phone-412", width: 412, height: 915, dpr: 1 },
  { name: "phone-375", width: 375, height: 667, dpr: 1 },
];

for (const s of SIZES) {
  test(`home scene looks the same: ${s.name}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: s.dpr });
    const page = await ctx.newPage();
    await page.route(/plausible\./, (r) => r.abort());
    await page.goto("/");
    await freezeHome(page);
    await expect(page).toHaveScreenshot(`home-${s.name}.png`, {
      animations: "allow",
      scale: "device",
      caret: "hide",
      // a perceptual per-pixel threshold plus a small share of differing
      // pixels (edge antialiasing: the hero logo is laid out at its real size
      // now instead of being a scaled-up bitmap)
      threshold: 0.12,
      maxDiffPixelRatio: 0.015,
    });
    await ctx.close();
  });
}
