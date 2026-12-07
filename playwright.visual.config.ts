import { defineConfig } from "@playwright/test";

// Visual regression for the home scene (npm run test:visual). The golden
// screenshots were taken from the original SVG + CSS-filter scene and are the
// reference look: performance work must not change what visitors see.
// Goldens are per OS (fonts and antialiasing differ); on a platform without
// goldens (CI's Linux) the run records them instead of failing.
const PORT = 4174;

export default defineConfig({
  testDir: "tests/visual",
  timeout: 90_000,
  fullyParallel: true,
  workers: 3,
  reporter: "list",
  snapshotPathTemplate: "tests/visual/__screenshots__/{arg}-{platform}{ext}",
  updateSnapshots: process.env.CI ? "missing" : "none",
  // VISUAL_BASE_URL compares another server (e.g. an old build) against the goldens
  use: { baseURL: process.env.VISUAL_BASE_URL ?? `http://localhost:${PORT}`, browserName: "chromium" },
  webServer: {
    command: `${process.env.E2E_SKIP_BUILD ? "" : "npm run build && "}node scripts/serve-dist.mjs dist ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
