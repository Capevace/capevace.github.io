import { test, expect } from "@playwright/test";
import { open, recordFrames, mainThreadBusy, totalBlockingTime, kb } from "./measure";

// The home page must be smooth on a phone: through the intro, while it sits
// idle (grid, sun and palms keep moving), and when leaving for MateffyOS.
// Budgets are per project; null = not measured there.
const BUDGET = {
  // frames per second through the 8 s intro / sitting idle / leaving for MateffyOS
  introMinFps: { phone: 50, desktop: 50, iphone: 50 },
  introMaxJank: { phone: 0.08, desktop: 0.06, iphone: 0.08 },
  idleMinFps: { phone: 55, desktop: 55, iphone: 55 },
  idleMaxJank: { phone: 0.03, desktop: 0.03, iphone: 0.03 },
  transitionMinFps: { phone: 45, desktop: 45, iphone: 45 },
  transitionMaxJank: { phone: 0.08, desktop: 0.08, iphone: 0.08 },
  // share of the time the main thread is busy while home sits idle
  idleMaxMainThread: { phone: 0.2, desktop: 0.1, iphone: null },
  // total blocking time while loading (long tasks beyond 50 ms each)
  loadMaxBlockingMs: { phone: 700, desktop: 650, iphone: null },
  // transferred bytes (compressed, like GitHub Pages serves them); the music
  // must not be among them, it only loads when sound is switched on
  homeMaxKB: { phone: 1400, desktop: 1400, iphone: 1400 },
  homeMaxScriptKB: { phone: 350, desktop: 350, iphone: 350 },
} as const;
type P = "phone" | "desktop" | "iphone";

const report = (name: string, v: unknown) => {
  test.info().annotations.push({ type: name, description: JSON.stringify(v) });
  console.log(`[${test.info().project.name}] ${name}: ${JSON.stringify(v)}`);
};

test("home: smooth intro, smooth idle, light page", async ({ page }, info) => {
  const p = info.project.name as P;
  const { cdp, bytes } = await open(page, info, "/");

  // intro: from the first frame until the scene has settled
  const intro = await recordFrames(page, 8000);
  report("intro", intro);

  await page.waitForTimeout(2500);
  let busy: number | null = null;
  let idle;
  if (cdp) busy = await mainThreadBusy(cdp, async () => (idle = await recordFrames(page, 4000)));
  else idle = await recordFrames(page, 4000);
  report("idle", { ...idle!, mainThread: busy });

  report("load", { totalKB: kb(bytes.total), scriptKB: kb(bytes.script) });
  report("biggest", [...bytes.byUrl].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([u, n]) => `${kb(n)}KB ${u.replace(/^https?:\/\/[^/]+/, "")}`));

  expect.soft(intro.fps, "intro fps").toBeGreaterThanOrEqual(BUDGET.introMinFps[p]);
  expect.soft(intro.jank, "intro: share of stuttering frames").toBeLessThanOrEqual(BUDGET.introMaxJank[p]);
  expect.soft(idle!.fps, "idle fps").toBeGreaterThanOrEqual(BUDGET.idleMinFps[p]);
  expect.soft(idle!.jank, "idle: share of stuttering frames").toBeLessThanOrEqual(BUDGET.idleMaxJank[p]);
  if (busy !== null && BUDGET.idleMaxMainThread[p] !== null)
    expect.soft(busy, "idle: main thread busy share").toBeLessThanOrEqual(BUDGET.idleMaxMainThread[p]!);
  expect.soft([...bytes.byUrl.keys()].filter((u) => u.endsWith(".mp3")), "no music downloaded before sound is on").toEqual([]);
  expect.soft(kb(bytes.total), "home page weight (KB transferred)").toBeLessThanOrEqual(BUDGET.homeMaxKB[p]);
  expect.soft(kb(bytes.script), "home JavaScript (KB transferred)").toBeLessThanOrEqual(BUDGET.homeMaxScriptKB[p]);
});

test("home: little blocking work while loading (median of 3 loads)", async ({ browser }, info) => {
  const p = info.project.name as P;
  test.skip(BUDGET.loadMaxBlockingMs[p] === null, "no long-task timing in WebKit");
  const runs: number[] = [];
  for (let i = 0; i < 3; i++) {
    const ctx = await browser.newContext(info.project.use);
    const page = await ctx.newPage();
    await open(page, info, "/");
    await page.waitForTimeout(5000);
    runs.push(Math.round(await totalBlockingTime(page)));
    await ctx.close();
  }
  const median = [...runs].sort((a, b) => a - b)[1];
  report("blocking", { runs, median });
  expect(median, "load: total blocking time (ms), median").toBeLessThanOrEqual(BUDGET.loadMaxBlockingMs[p]!);
});

test("home → MateffyOS transition is smooth", async ({ page }, info) => {
  const p = info.project.name as P;
  await open(page, info, "/");
  await page.waitForTimeout(9000);
  const frames = recordFrames(page, 3000);
  await page.getByRole("link", { name: /Start MateffyOS/i }).first().click();
  const f = await frames;
  report("transition", f);
  expect.soft(f.fps, "transition fps").toBeGreaterThanOrEqual(BUDGET.transitionMinFps[p]);
  expect.soft(f.jank, "transition: share of stuttering frames").toBeLessThanOrEqual(BUDGET.transitionMaxJank[p]);
});
