import type { Page, TestInfo, CDPSession } from "@playwright/test";

/** Open a page the way a visitor's phone would (CPU throttle on Chromium) */
export async function open(page: Page, info: TestInfo, path: string) {
  await page.route(/plausible\.|huggingface\.co|hf\.co|cdn-lfs/, (r) => r.abort());
  let cdp: CDPSession | null = null;
  const throttle = info.project.metadata.cpuThrottle as number | undefined;
  if (info.project.use.browserName !== "webkit" && !/webkit|iphone/i.test(info.project.name)) {
    cdp = await page.context().newCDPSession(page);
    if (throttle) await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
    await cdp.send("Performance.enable");
  }
  // long tasks, collected from the very start
  await page.addInitScript(() => {
    const w = window as unknown as { __longTasks: number[] };
    w.__longTasks = [];
    try {
      new PerformanceObserver((l) => l.getEntries().forEach((e) => w.__longTasks.push(e.duration))).observe({ type: "longtask", buffered: true });
    } catch {
      /* WebKit has no longtask entries */
    }
  });
  // bytes over the wire (compressed where the server compresses, like Pages)
  const bytes = { total: 0, script: 0, byUrl: new Map<string, number>() };
  page.on("requestfinished", async (req) => {
    const r = await req.response();
    if (!r) return;
    try {
      const n = (await req.sizes()).responseBodySize;
      bytes.total += n;
      bytes.byUrl.set(r.url(), n);
      if (req.resourceType() === "script") bytes.script += n;
    } catch {
      /* redirects, aborted requests */
    }
  });
  await page.goto(path);
  if (cdp) {
    // numbers from a CPU-emulated GPU say nothing about real devices
    const renderer = await page.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      const e = gl?.getExtension("WEBGL_debug_renderer_info");
      return gl && e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : "none";
    });
    info.annotations.push({ type: "renderer", description: renderer });
    if (/swiftshader|llvmpipe|software/i.test(renderer))
      throw new Error(`Performance tests need a GPU, but Chromium is rendering with "${renderer}". Run them on a Mac (see tests/perf/README.md).`);
  }
  return { cdp, bytes };
}

export interface Frames {
  fps: number;
  p95: number;
  /** share of frames that took longer than 25 ms (1.5 frames at 60 Hz: a visible stutter) */
  jank: number;
  count: number;
}

/** Record animation frames for `ms` and summarise them */
export async function recordFrames(page: Page, ms: number): Promise<Frames> {
  const ts: number[] = await page.evaluate(
    (ms) =>
      new Promise((res) => {
        const out: number[] = [];
        const t0 = performance.now();
        const f = (t: number) => {
          out.push(t);
          if (t - t0 < ms) requestAnimationFrame(f);
          else res(out);
        };
        requestAnimationFrame(f);
      }),
    ms,
  );
  const d = ts.slice(1).map((t, i) => t - ts[i]);
  const sorted = [...d].sort((a, b) => a - b);
  return {
    fps: Math.round((d.length * 1000) / (ts[ts.length - 1] - ts[0])),
    p95: Math.round(sorted[Math.floor(sorted.length * 0.95)] ?? 0),
    jank: Number((d.filter((x) => x > 25).length / Math.max(1, d.length)).toFixed(3)),
    count: d.length,
  };
}

/** Share of wall time the main thread was busy (Chromium only) */
export async function mainThreadBusy(cdp: CDPSession, during: () => Promise<unknown>) {
  const get = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  const a = await get();
  await during();
  const b = await get();
  return Number(((b.TaskDuration - a.TaskDuration) / (b.Timestamp - a.Timestamp)).toFixed(3));
}

export const totalBlockingTime = (page: Page) =>
  page.evaluate(() => (window as unknown as { __longTasks: number[] }).__longTasks.reduce((s, d) => s + Math.max(0, d - 50), 0));

export const kb = (n: number) => Math.round(n / 1024);
