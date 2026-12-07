import { defineConfig, devices } from "@playwright/test";

// Performance budgets (npm run test:perf). Every change must keep the site
// within these numbers; see tests/perf/README.md for what each one guards.
//
// "phone" is a mid-range Android phone: Pixel 7 screen, CPU slowed 4x (the
// Lighthouse mobile setting). "iphone" is Safari's engine (WebKit) on an
// iPhone 13 screen; WebKit can't be CPU-throttled, so its budgets are frame
// rate only.
//
// Chromium runs on the GPU (Metal/ANGLE) like a real browser: headless
// Chromium otherwise draws WebGL with SwiftShader on the CPU, which no
// visitor's device does. That needs a machine with a GPU: locally a Mac, in
// CI a macOS runner (see .github/workflows/perf.yml).
// PERF_BASE_URL measures another server, e.g. an old build for comparison.
const PORT = 4175;
const gpu = { launchOptions: { args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] } };

export default defineConfig({
  testDir: "tests/perf",
  timeout: 120_000,
  // timing tests must not compete with each other for the CPU
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: process.env.PERF_BASE_URL ?? `http://localhost:${PORT}` },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"], ...gpu }, metadata: { cpuThrottle: 4 } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, ...gpu }, metadata: { cpuThrottle: 2 } },
    { name: "iphone", use: { ...devices["iPhone 13"] } },
  ],
  webServer: {
    command: `${process.env.E2E_SKIP_BUILD ? "" : "npm run build && "}node scripts/serve-dist.mjs dist ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
