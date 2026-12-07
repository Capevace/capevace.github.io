import { test, expect, type Page } from "@playwright/test";

// Every page must render without a JavaScript error, and the main
// interactions on each page must work. Errors are collected per test and
// checked at the end, so a crash anywhere (e.g. a page that throws
// while rendering) fails the test that triggered it.

const PAGES = [
  { path: "/", title: /Lukas Mateffy · Software Researcher/ },
  { path: "/about", title: /About Lukas Mateffy/ },
  { path: "/projects", title: /Projects · Lukas Mateffy/ },
  { path: "/research", title: /Research · Lukas Mateffy/ },
  { path: "/contact", title: /Contact · Lukas Mateffy/ },
  { path: "/privacy", title: /Privacy · Lukas Mateffy/ },
];

// third-party noise that says nothing about the site itself
const IGNORED = [/plausible/i, /Failed to load resource/i, /net::ERR_/i, /autoplay|play\(\) request/i, /Button failed to load, iconName/];

let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error" && !IGNORED.some((r) => r.test(m.text()))) errors.push(`console: ${m.text()}`);
  });
  // analytics and Clippo's embedding model download are external; keep tests offline and fast
  await page.route(/plausible\.|huggingface\.co|hf\.co|cdn-lfs/, (r) => r.abort());
});

test.afterEach(async () => {
  expect(errors, "no JavaScript errors").toEqual([]);
});

/** The app rendered something real (not a blank root after a crash) */
async function expectRendered(page: Page) {
  await expect(page.locator("#root")).not.toBeEmpty();
  // give lazy chunks and entrance animations a moment to throw if they are going to
  await page.waitForTimeout(800);
  await expect(page.locator("#root")).not.toBeEmpty();
}

/** Desktop windows are found by their title bar text */
const win = (page: Page, title: string | RegExp) =>
  page.locator("section.os-window").filter({ has: page.locator(".os-titlebar-text", { hasText: title }) });

for (const p of PAGES) {
  test(`${p.path} renders`, async ({ page }) => {
    const res = await page.goto(p.path);
    expect(res?.status()).toBe(200);
    await expect(page).toHaveTitle(p.title);
    await expectRendered(page);
  });
}

test("desktop boots even when every third-party server hangs", async ({ page }) => {
  // An analytics server once stopped answering and its (deferred) script held
  // back the app module: visitors saw an empty blue desktop. Nothing from
  // another origin may delay the boot; these requests never complete.
  await page.route((url) => url.hostname !== "localhost", () => new Promise(() => undefined));
  await page.goto("/about", { waitUntil: "commit" });
  await expect(page.locator(".os-desktop")).toHaveAttribute("data-phase", "idle", { timeout: 15_000 });
  await expect(win(page, "About Me.txt")).toBeVisible();
});

test("prerendered windows still appear when the app's JS never runs", async ({ page }) => {
  await page.route(/\/assets\/index\.js$/, (r) => r.abort());
  await page.goto("/about");
  await expect.poll(() => win(page, "About Me.txt").evaluate((el) => getComputedStyle(el).opacity), { timeout: 8_000 }).toBe("1");
  errors = errors.filter((e) => !/index\.js|Failed to load/i.test(e));
});

test("home: the WebGL scene draws, and browsers without WebGL2 get the SVG scene", async ({ page, browser }) => {
  await page.goto("/");
  const canvas = page.locator("canvas[aria-hidden]").first();
  // the canvas is shown once its first frame is drawn
  await expect.poll(() => canvas.evaluate((el) => getComputedStyle(el.parentElement!).opacity), { timeout: 15_000 }).toBe("1");
  await expect(page.locator(".scene-loader")).toHaveCount(0);

  const ctx = await browser.newContext();
  const old = await ctx.newPage();
  await old.route(/plausible\.|huggingface\.co|hf\.co|cdn-lfs/, (r) => r.abort());
  await old.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type === "webgl2" ? null : (get as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof get;
  });
  const errs: string[] = [];
  old.on("pageerror", (e) => errs.push(e.message));
  await old.goto("/");
  await expect(old.locator("video.ferrari")).toBeAttached({ timeout: 15_000 });
  await expect(old.locator("img[src*='server-trimmed']").first()).toBeAttached();
  expect(errs).toEqual([]);
  await ctx.close();
});

test("home: hero buttons open MateffyOS and the projects", async ({ page }) => {
  await page.goto("/");
  await expectRendered(page);
  await page.getByRole("link", { name: /See projects/i }).first().click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(win(page, "All Projects")).toBeVisible();

  await page.goto("/");
  await page.getByRole("link", { name: /Start MateffyOS/i }).first().click();
  await expect(page).toHaveURL(/\/(about|projects|research|contact)$/);
  await expectRendered(page);
});

test("nav icons move between all desktop pages", async ({ page, isMobile }) => {
  await page.goto("/about");
  await expectRendered(page);
  for (const [label, url, window] of [
    ["Projects", /\/projects$/, "All Projects"],
    ["Research", /\/research$/, /Publications/],
    ["Contact", /\/contact$/, /Business Card/],
    ["About", /\/about$/, "About Me.txt"],
  ] as const) {
    await page.getByRole("link", { name: label, exact: true }).first().click();
    await expect(page).toHaveURL(url);
    await expect(win(page, window).first()).toBeAttached();
    if (!isMobile) await expect(win(page, window).first()).toBeVisible();
  }
});

test("about: portrait tabs switch picture and caption", async ({ page }) => {
  await page.goto("/about");
  const viewer = win(page, /Image Viewer/);
  await expect(viewer).toBeVisible();
  const tabs = viewer.getByRole("tab");
  const count = await tabs.count();
  expect(count).toBeGreaterThan(1);
  const captions = new Set<string>();
  for (let i = 0; i < count; i++) {
    await tabs.nth(i).click();
    await expect(tabs.nth(i)).toHaveAttribute("aria-selected", "true");
    const img = viewer.locator("img.ao-portrait");
    await expect(img).toBeVisible();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    captions.add((await viewer.locator("p", { hasText: "“" }).innerText()).trim());
  }
  expect(captions.size, "every picture has its own caption").toBe(count);
  // keyboard: arrow keys move between tabs
  await tabs.nth(0).click();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
});

test("about: System Properties tabs and history.log", async ({ page }) => {
  await page.goto("/about");
  const sys = win(page, "System Properties");
  await sys.scrollIntoViewIfNeeded();
  for (const name of ["Components", "Performance", "General"]) {
    await sys.getByRole("tab", { name }).click();
    await expect(sys.getByRole("tab", { name })).toHaveAttribute("aria-selected", "true");
    await expect(sys.getByRole("tabpanel")).not.toBeEmpty();
  }
  // the pixel portrait on the little monitor
  await sys.getByRole("tab", { name: "General" }).click();
  await expect(sys.locator(".ao-monitor img")).toBeVisible();
  await expect(win(page, "history.log")).toBeAttached();
  await expect(page.getByText(/Installing|Setup has been running/)).toHaveCount(0);
});

test("projects: explorer search filters the list", async ({ page, isMobile }) => {
  test.skip(isMobile, "the explorer search box is desktop-only");
  await page.goto("/projects");
  const explorer = win(page, "All Projects");
  await expect(explorer).toBeVisible();
  const rows = explorer.locator("table tbody tr");
  const before = await rows.count();
  expect(before).toBeGreaterThan(20);
  await explorer.getByPlaceholder(/Search projects/i).fill("laravel");
  await expect.poll(() => rows.count()).toBeLessThan(before);
  expect(await rows.count()).toBeGreaterThan(0);
});

test("contact: business card flips", async ({ page }) => {
  await page.goto("/contact");
  const card = win(page, /Business Card/);
  await card.scrollIntoViewIfNeeded();
  await card.getByRole("button", { name: /Flip card/i }).click();
  await expectRendered(page);
});

test("contact: the vCard downloads with name, email and the portrait photo", async ({ page }) => {
  await page.goto("/contact");
  const card = win(page, /Business Card/);
  await card.scrollIntoViewIfNeeded();
  const save = card.getByRole("link", { name: /Save to contacts/i });
  await expect(save).toHaveAttribute("download", "lukas-mateffy.vcf");
  const href = (await save.getAttribute("href"))!;
  expect(href).toMatch(/^data:text\/vcard/);
  const vcf = decodeURIComponent(href.slice(href.indexOf(",") + 1));
  expect(vcf).toMatch(/^BEGIN:VCARD\r\n/);
  expect(vcf).toContain("FN:Lukas Mateffy");
  expect(vcf).toContain("EMAIL;TYPE=INTERNET,PREF:");
  const photo = vcf.match(/PHOTO;ENCODING=b;TYPE=JPEG:([\s\S]*?)\r\nEND:VCARD/)?.[1].replace(/\r\n /g, "");
  expect(photo, "PHOTO field").toBeTruthy();
  const bytes = Buffer.from(photo!, "base64");
  expect(bytes.subarray(0, 3).toString("hex"), "a JPEG").toBe("ffd8ff");
  for (const line of vcf.split("\r\n")) expect(line.length).toBeLessThanOrEqual(75);
});

test("privacy policy: linked from home and the taskbar, one window", async ({ page }) => {
  await page.goto("/");
  await page.locator("a.home-privacy-link").click();
  await expect(page).toHaveURL(/\/privacy$/);
  const policy = win(page, "Privacy Policy.txt");
  await expect(policy).toBeAttached();
  await expect(policy.getByRole("heading", { name: "Privacy policy", level: 1 })).toBeAttached();
  for (const s of ["Who is responsible", "Cookies and local storage", "Your rights"]) await expect(policy.getByRole("heading", { name: new RegExp(s) })).toBeAttached();
  const imprint = win(page, "Imprint.txt");
  await expect(imprint).toBeAttached();
  await expect(imprint).toContainText("Lübeck");
  await page.goto("/about");
  await expect(page.locator("a.os-tray-link")).toHaveAttribute("href", "/privacy");
});

test("Clippo answers a question", async ({ page, isMobile }) => {
  test.skip(isMobile, "Clippo is checked on desktop");
  await page.goto("/about");
  const input = page.getByPlaceholder(/Ask\. If you must/);
  if (!(await input.isVisible().catch(() => false))) {
    await page.getByRole("button", { name: /Clippo/i }).first().click();
  }
  await expect(input).toBeVisible({ timeout: 15_000 });
  const log = page.locator(".klm-log");
  const before = await log.locator(".klm-msg").count();
  await input.fill("what typescript projects does he have?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect.poll(() => log.locator(".klm-msg").count(), { timeout: 10_000 }).toBeGreaterThan(before + 1);
  await expect(log).toContainText(/TypeScript/i);
});

test("text mode: Markdown twins, llms.txt and security.txt are served", async ({ request, page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "plain HTTP: one browser is enough");
  const twins = [
    { path: "/index.md", html: "/", has: "Lukas Mateffy" },
    { path: "/about.md", html: "/about", has: "history.log" },
    { path: "/projects.md", html: "/projects", has: "## Featured" },
    { path: "/research.md", html: "/research", has: "mateffy.org/publications/" },
    { path: "/contact.md", html: "/contact", has: "hello@mateffy.me" },
    { path: "/privacy.md", html: "/privacy", has: "## Imprint" },
  ];
  for (const t of twins) {
    const res = await request.get(t.path);
    expect(res.status(), t.path).toBe(200);
    expect(res.headers()["content-type"], t.path).toMatch(/^text\/markdown/);
    const body = await res.text();
    expect(body, t.path).toContain("text-mode version of MateffyOS");
    expect(body, t.path).toContain(t.has);
    // nav between the twins (the current page is bold, not linked)
    expect(body, t.path).toContain(t.path === "/projects.md" ? "**Projects**" : "[Projects](/projects.md)");
    expect(body, `${t.path} has no leftover HTML`).not.toMatch(/<(div|span|p|article)\b/);
    // the HTML page advertises its twin
    await page.goto(t.html);
    await expect(page.locator(`link[rel="alternate"][type="text/markdown"][href="${t.path}"]`)).toHaveCount(1);
  }

  const llms = await request.get("/llms.txt");
  expect(llms.status()).toBe(200);
  expect(llms.headers()["content-type"]).toMatch(/^text\/plain/);
  const llmsBody = await llms.text();
  expect(llmsBody).toMatch(/^# Lukas Mateffy\n\n> /);
  for (const t of twins) expect(llmsBody).toContain(`https://mateffy.me${t.path}`);

  const full = await request.get("/llms-full.txt");
  expect(full.status()).toBe(200);
  expect(await full.text()).toContain("## Imprint");

  const sec = await request.get("/.well-known/security.txt");
  expect(sec.status()).toBe(200);
  expect(sec.headers()["content-type"]).toMatch(/^text\/plain/);
  const secBody = await sec.text();
  expect(secBody).toContain("Contact: mailto:hello@mateffy.me");
  expect(secBody).toContain("Canonical: https://mateffy.me/.well-known/security.txt");
  const expires = Date.parse(/^Expires: (.+)$/m.exec(secBody)?.[1] ?? "");
  expect(expires, "security.txt has not expired").toBeGreaterThan(Date.now());

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Sitemap: https://mateffy.me/sitemap.xml");
  expect(robots).toContain("llms.txt");
  expect((await request.get("/humans.txt")).status()).toBe(200);
});

test("programs: Start menu opens apps as windows that survive page switches", async ({ page }) => {
  await page.goto("/about");
  const openFromStart = async (name: string) => {
    await page.locator(".os-start").click();
    // (third-party games carry a "web" hint in their accessible name)
    await page.getByRole("menuitem", { name: new RegExp(`^${name}( web)?$`) }).click();
  };
  // MS-DOS Prompt: a real (simulated) shell
  await openFromStart("MS-DOS Prompt");
  const dos = page.locator('.app-win[data-app="dos"]');
  await expect(dos).toContainText("C:\\>", { timeout: 20_000 });
  await page.keyboard.type("ver");
  await page.keyboard.press("Enter");
  await expect(dos).toContainText("MateffyOS", { timeout: 10_000 });
  // a self-hosted game in an iframe, and a third-party one behind its notice
  await openFromStart("Zigtris");
  await expect(page.locator('.app-win[data-app="w4-zigtris"] iframe')).toHaveAttribute("src", /\/apps\/wasm4\/\?cart=zigtris/);
  await openFromStart("Surfd");
  const surfd = page.locator('.app-win[data-app="surfd"]');
  await expect(surfd).toContainText("surfd.net");
  await expect(surfd.locator("iframe")).toHaveCount(0);
  // LEGO Island needs its own tab (SharedArrayBuffer): a plain link
  await page.locator(".os-start").click();
  await expect(page.getByRole("menuitem", { name: /^LEGO Island/ })).toHaveAttribute("href", "https://isle.pizza/");
  await page.keyboard.press("Escape");
  // no taskbar buttons for programs; they stay open on another page
  await expect(page.locator(".os-taskbar")).not.toContainText("Zigtris");
  await openFromStart("Snake");
  // (on phones the nav steps aside while a program is open: use the Start menu)
  await page.locator(".os-start").click();
  await page.getByRole("menuitem", { name: "Privacy & Imprint" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.locator('.app-win[data-app="snake"]')).toBeVisible();
  await page.locator('.app-win[data-app="snake"] .os-cap[aria-label="Close Snake"]').click();
  await expect(page.locator('.app-win[data-app="snake"]')).toHaveCount(0);
  await expect(page.locator('.app-win[data-app="dos"]')).toBeVisible();
});
