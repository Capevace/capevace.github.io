// The Processes tab: what is on the page right now, built fresh every second
// from the live DOM (scripts, stylesheets, <style> tags, images, iframes) and
// the browser's Resource Timing for real sizes and load times. Files inside a
// self-hosted program's iframe are read from that frame's own timing.
import { appById, APPS } from "../registry";
import { useApps } from "../store";

export type Proc = {
  key: string;
  /** file name as served (hashed Vite chunks included) */
  name: string;
  url: string;
  type: string;
  /** compressed bytes as delivered (encodedBodySize); null = unknown */
  size: number | null;
  /** bytes after decompression */
  unpacked: number | null;
  /** where the bytes came from this time */
  from: "network" | "cache" | "inline" | "unknown";
  /** request start to last byte, ms */
  ms: number | null;
  /** program window this belongs to */
  app?: string;
};

const EXT_TYPE: [RegExp, string][] = [
  [/\.(m?js|tsx?|jsx)$/, "JS"],
  [/\.css$/, "CSS"],
  [/\.(woff2?|ttf|otf)$/, "Font"],
  [/\.(png|jpe?g|webp|avif|gif|svg|ico|bmp|cur)$/, "Image"],
  [/\.(mp4|webm)$/, "Video"],
  [/\.(mp3|ogg|wav|m4a|flac)$/, "Audio"],
  [/\.wasm(\.gz)?$/, "WASM"],
  [/\.(json|md|txt|xml)$/, "Data"],
  [/\.(gz|zip|tar|pack)$/, "Archive"],
  [/\.html?$/, "HTML"],
];

const typeOfPath = (path: string, initiator?: string) => {
  for (const [re, t] of EXT_TYPE) if (re.test(path)) return t;
  if (initiator === "script" || initiator === "link") return "JS";
  if (initiator === "css") return "CSS asset";
  if (initiator === "fetch" || initiator === "xmlhttprequest") return "Data";
  return initiator || "File";
};

const clean = (url: string) => url.split("#")[0];

function fileName(url: string, base: string) {
  try {
    const u = new URL(url, base);
    const file = decodeURIComponent(u.pathname.split("/").filter(Boolean).pop() ?? "") || u.host || "/";
    return u.origin === location.origin ? file : `${file} (${u.host})`;
  } catch {
    return url;
  }
}

/** Latest timing entry per URL for a window (main page or same-origin frame) */
function timings(win: Window) {
  const map = new Map<string, PerformanceResourceTiming>();
  try {
    for (const e of win.performance.getEntriesByType("resource") as PerformanceResourceTiming[]) map.set(clean(e.name), e);
  } catch {
    /* cross-origin */
  }
  return map;
}

function measured(e: PerformanceResourceTiming | PerformanceNavigationTiming | undefined) {
  if (!e) return { size: null, unpacked: null, from: "unknown" as const, ms: null };
  const opaque = !e.transferSize && !e.encodedBodySize && !e.decodedBodySize;
  if (opaque) return { size: null, unpacked: null, from: "unknown" as const, ms: e.duration || null };
  return {
    size: e.encodedBodySize,
    unpacked: e.decodedBodySize,
    // transferSize includes headers; 0 means served from the HTTP cache
    from: e.transferSize > 0 ? ("network" as const) : ("cache" as const),
    ms: e.duration,
  };
}

const enc = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;
const textBytes = (s: string) => (enc ? enc.encode(s).length : s.length);

/** /apps/<dir>/… files fetched by a program (C IDE's compiler, Laravel's PHP) belong to that program */
const appForPath = (path: string, open: Set<string>) => {
  const m = /^\/apps\/([^/]+)\//.exec(path);
  if (!m) return { owned: false, app: undefined };
  const dir = m[1];
  const app = APPS.find((a) => a.id === dir || ("src" in a && a.src.startsWith(`/apps/${dir}/`)));
  return { owned: true, app: app && open.has(app.id) ? app.id : undefined };
};

export function readProcs(openApps: string[]): Proc[] {
  const out: Proc[] = [];
  const seen = new Set<string>();
  const open = new Set(openApps);
  const main = timings(window);
  const add = (p: Proc) => {
    if (seen.has(p.key)) return;
    seen.add(p.key);
    out.push(p);
  };
  const fromUrl = (url: string, type?: string, extra: Partial<Proc> = {}) => {
    const u = clean(new URL(url, location.href).href);
    const e = main.get(u);
    add({
      key: u,
      name: fileName(u, location.href),
      url: u,
      type: type ?? typeOfPath(new URL(u).pathname, e?.initiatorType),
      ...measured(e),
      ...extra,
    });
  };

  // The page itself
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  add({ key: "document", name: `${location.pathname === "/" ? "index" : location.pathname.slice(1)}.html`, url: location.href, type: "Document", ...measured(nav) });

  // Scripts: <script src> tags, plus every JS module the page has imported
  // (lazy chunks and workers stay loaded once they ran)
  document.querySelectorAll<HTMLScriptElement>("script[src]").forEach((s) => fromUrl(s.src, "JS"));
  document.querySelectorAll<HTMLLinkElement>('link[rel="modulepreload"][href]').forEach((l) => fromUrl(l.href, "JS"));
  for (const [u, e] of main) {
    const path = new URL(u).pathname;
    if (/\.m?js$/.test(path) && !appForPath(path, open).owned) fromUrl(u, e.initiatorType === "other" ? "JS (worker)" : "JS");
  }

  // Stylesheets that are applied right now, and inline <style> blocks
  let inline = 0;
  for (const sheet of Array.from(document.styleSheets)) {
    const owner = sheet.ownerNode as Element | null;
    if (sheet.href) fromUrl(sheet.href, "CSS");
    else if (owner?.tagName === "STYLE") {
      const text = owner.textContent ?? "";
      const id = owner.getAttribute("data-vite-dev-id");
      inline++;
      add({
        key: `style${inline}`,
        name: id ? `${id.split("/").pop()} (inline)` : `<style> #${inline}`,
        url: id ?? "",
        type: "CSS (inline)",
        size: textBytes(text),
        unpacked: textBytes(text),
        from: "inline",
        ms: null,
      });
    }
  }

  // Fonts and images the stylesheets pulled in (still in use while the sheet is)
  for (const [u, e] of main) {
    if (e.initiatorType !== "css") continue;
    const path = new URL(u).pathname;
    if (!appForPath(path, open).owned) fromUrl(u);
  }

  // Images on the page (current source of each <img>, favicons)
  document.querySelectorAll<HTMLImageElement>("img").forEach((img) => {
    const src = img.currentSrc || img.src;
    if (!src) return;
    if (src.startsWith("data:")) return; // pixel icons are generated SVG data, not files
    fromUrl(src, "Image");
  });
  document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"][href]').forEach((l) => fromUrl(l.href, "Image"));

  // Audio / data the page fetched for itself (sound effects, text twins…)
  for (const [u, e] of main) {
    if (e.initiatorType !== "fetch" && e.initiatorType !== "xmlhttprequest") continue;
    const path = new URL(u).pathname;
    const { owned, app } = appForPath(path, open);
    if (owned && !app) continue; // that program is closed again
    if (new URL(u).origin !== location.origin && !owned) continue;
    fromUrl(u, undefined, app ? { app, name: `${appById(app)?.short ?? app} › ${fileName(u, location.href)}` } : {});
  }

  // Program windows: one row per frame, plus the files inside self-hosted ones
  document.querySelectorAll<HTMLIFrameElement>("iframe").forEach((f, i) => {
    const app = f.closest<HTMLElement>(".app-win")?.dataset.app;
    const label = (app && appById(app)?.short) || "frame";
    let doc: Window | null = null;
    try {
      doc = f.contentWindow && f.contentWindow.location.href ? f.contentWindow : null;
    } catch {
      doc = null;
    }
    const src = f.src || (f.srcdoc ? "srcdoc" : "about:blank");
    if (!doc) {
      // a sandboxed preview (srcdoc, opaque origin) or another site's page
      const sandboxed = !f.src && !!f.srcdoc;
      const n = sandboxed ? textBytes(f.srcdoc) : null;
      add({
        key: `frame${i}`,
        name: `${label} › ${sandboxed ? "(sandboxed preview)" : fileName(src, location.href)}`,
        url: src,
        type: sandboxed ? "Frame (sandbox)" : "Frame (other site)",
        size: n,
        unpacked: n,
        from: sandboxed ? "inline" : "unknown",
        ms: null,
        app,
      });
      return;
    }
    const fnav = doc.performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const srcdoc = !f.src && !!f.srcdoc;
    add({
      key: `frame${i}`,
      name: `${label} › ${srcdoc ? "(generated page)" : fileName(src, location.href)}`,
      url: src,
      type: "Frame",
      ...(srcdoc ? { size: textBytes(f.srcdoc), unpacked: textBytes(f.srcdoc), from: "inline" as const, ms: null } : measured(fnav)),
      app,
    });
    for (const [u, e] of timings(doc)) {
      add({
        key: `frame${i}:${u}`,
        name: `${label} › ${fileName(u, doc.location.href)}`,
        url: u,
        type: typeOfPath(new URL(u).pathname, e.initiatorType),
        ...measured(e),
        app,
      });
    }
  });

  return out;
}

export const useOpenApps = () => useApps().wins.map((w) => w.id);
