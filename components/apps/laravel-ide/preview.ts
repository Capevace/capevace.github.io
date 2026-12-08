// Turns the app's HTTP responses into documents for the preview iframe.
//
// The iframe is sandboxed (scripts and forms only, no allow-same-origin: an
// opaque origin that can't reach this site, its storage or cookies) and its
// CSP allows no network at all. The page's own stylesheets, scripts and
// images are fetched from the app (through PHP) and inlined. A small bridge
// script sends link clicks, form submits and fetch() calls up to the IDE,
// which runs them through Laravel and swaps in the next document.
import type { HttpResponse } from "./protocol";

/** the app's own address (APP_URL); requests never leave the browser */
export const ORIGIN = "http://localhost";

const CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval'",
  "style-src 'unsafe-inline'",
  "img-src data:",
  "font-src data:",
  "media-src data:",
  "connect-src 'none'",
  "form-action 'none'",
  "frame-src 'none'",
].join("; ");

const BRIDGE = `(function () {
  var ORIGIN = ${JSON.stringify(ORIGIN)};
  function send(m) { m.lvide = 1; parent.postMessage(m, "*"); }
  function local(u) { return u.origin === ORIGIN ? u.pathname + u.search : null; }
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0) return;
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var raw = a.getAttribute("href");
    if (!raw || raw.charAt(0) === "#" || /^javascript:/i.test(raw)) return;
    e.preventDefault();
    var u = new URL(raw, document.baseURI);
    var p = local(u);
    if (p !== null) send({ type: "nav", method: "GET", url: p });
    else if (/^https?:$/.test(u.protocol)) send({ type: "external", url: u.href });
  });
  document.addEventListener("submit", function (e) {
    if (e.defaultPrevented) return;
    e.preventDefault();
    var f = e.target, s = e.submitter;
    var method = ((s && s.getAttribute("formmethod")) || f.getAttribute("method") || "GET").toUpperCase();
    var u = new URL((s && s.getAttribute("formaction")) || f.getAttribute("action") || "", document.baseURI);
    var fd;
    try { fd = new FormData(f, s); } catch (_) { fd = new FormData(f); }
    var fields = [];
    fd.forEach(function (v, k) { fields.push([k, typeof v === "string" ? v : ""]); });
    var p = local(u);
    if (p === null) return send({ type: "external", url: u.href });
    send({ type: "nav", method: method === "POST" ? "POST" : "GET", url: p, fields: fields });
  });
  var seq = 0, waiting = {};
  window.addEventListener("message", function (e) {
    var d = e.data;
    if (e.source !== parent || !d || d.lvide !== 1 || d.type !== "fetched") return;
    var w = waiting[d.id];
    if (!w) return;
    delete waiting[d.id];
    if (d.error) w.reject(new TypeError(d.error));
    else w.resolve(new Response(d.status === 204 || d.status === 304 ? null : d.body, { status: d.status, headers: d.headers }));
  });
  window.fetch = function (input, init) {
    var req;
    try { req = new Request(input, init); } catch (err) { return Promise.reject(err); }
    var p = local(new URL(req.url));
    if (p === null) return Promise.reject(new TypeError("This preview can only fetch from the app itself"));
    return req.arrayBuffer().then(function (body) {
      var headers = {};
      req.headers.forEach(function (v, k) { headers[k] = v; });
      return new Promise(function (resolve, reject) {
        var id = ++seq;
        waiting[id] = { resolve: resolve, reject: reject };
        send({ type: "fetch", id: id, method: req.method, url: p, headers: headers, body: body.byteLength ? body : null });
      });
    });
  };
  if (window.navigation) navigation.addEventListener("navigate", function (e) {
    if (!e.cancelable || e.hashChange || e.downloadRequest) return;
    var p = local(new URL(e.destination.url));
    if (p === null) return;
    e.preventDefault();
    send({ type: "nav", method: "GET", url: p });
  });
})();`;

export const header = (res: HttpResponse, name: string) => res.headers[name.toLowerCase()]?.[0] ?? "";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function base64(bytes: Uint8Array) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** "/css/app.css" or "http://localhost/css/app.css" → "/css/app.css"; anything else → null */
export function localPath(u: string | null, from: string): string | null {
  if (!u || u.startsWith("data:")) return null;
  try {
    const x = new URL(u, ORIGIN + from);
    return x.origin === ORIGIN ? x.pathname + x.search : null;
  } catch {
    return null;
  }
}

const head = (path: string) =>
  `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}">` +
  `<base href="${esc(ORIGIN + path)}"><script>${BRIDGE}</script>`;

const plain = (path: string, body: string, bg = "#fff") =>
  `<!doctype html><html><head>${head(path)}<style>body{margin:0;padding:12px;background:${bg};color:#1e1433;font:12px/1.5 ui-monospace,Menlo,Consolas,monospace}pre{margin:0;white-space:pre-wrap;word-break:break-word}.k{color:#7a2fc0}.s{color:#a24400}.n{color:#c2185b}</style></head><body>${body}</body></html>`;

function prettyJson(text: string) {
  try {
    const out = JSON.stringify(JSON.parse(text), null, 2);
    return esc(out).replace(/(&quot;(?:[^&]|&(?!quot;))*?&quot;)(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)/gi, (m, str, colon, kw, num) =>
      str ? `<span class="${colon ? "k" : "s"}">${str}</span>${colon ?? ""}` : kw ? `<span class="n">${kw}</span>` : num ? `<span class="n">${num}</span>` : m,
    );
  } catch {
    return esc(text);
  }
}

/**
 * The document to show for a response. `fetchAsset` loads the page's own
 * CSS / JS / images from the app so they can be inlined.
 */
export async function buildDocument(res: HttpResponse, path: string, fetchAsset: (path: string) => Promise<HttpResponse | null>): Promise<string> {
  const type = header(res, "content-type").toLowerCase();
  const dec = new TextDecoder();
  if (!res.body.length) return plain(path, `<pre>${res.status} ${type ? `(${esc(type)})` : ""}\n\nEmpty response.</pre>`);
  if (type.startsWith("image/")) return plain(path, `<img alt="" style="max-width:100%" src="data:${esc(type)};base64,${base64(res.body)}">`, "#e6dcee");
  if (type.includes("json")) return plain(path, `<pre>${prettyJson(dec.decode(res.body))}</pre>`);
  if (type && !type.startsWith("text/html")) {
    if (/^text\/|javascript|xml|css/.test(type)) return plain(path, `<pre>${esc(dec.decode(res.body))}</pre>`);
    return plain(path, `<pre>${esc(type)}, ${res.body.length} bytes</pre>`);
  }

  const doc = new DOMParser().parseFromString(dec.decode(res.body), "text/html");
  // inline the page's own assets (only from the app; at most 40 of them)
  let budget = 40;
  const load = async (raw: string | null) => {
    const p = localPath(raw, path);
    if (!p || budget-- <= 0) return null;
    const r = await fetchAsset(p);
    return r && r.status === 200 ? r : null;
  };
  for (const link of Array.from(doc.querySelectorAll<HTMLLinkElement>("link[href]"))) {
    const rel = (link.getAttribute("rel") ?? "").toLowerCase();
    if (rel.includes("stylesheet")) {
      const r = await load(link.getAttribute("href"));
      if (!r) continue;
      const style = doc.createElement("style");
      if (link.media) style.media = link.media;
      style.textContent = dec.decode(r.body);
      link.replaceWith(style);
    } else if (rel.includes("icon")) {
      const r = await load(link.getAttribute("href"));
      if (r) link.setAttribute("href", `data:${header(r, "content-type") || "image/x-icon"};base64,${base64(r.body)}`);
    }
  }
  for (const s of Array.from(doc.querySelectorAll<HTMLScriptElement>("script[src]"))) {
    const r = await load(s.getAttribute("src"));
    if (!r) continue;
    s.removeAttribute("src");
    s.textContent = dec.decode(r.body).replace(/<\/(script)/gi, "<\\/$1");
  }
  for (const img of Array.from(doc.querySelectorAll<HTMLImageElement>("img[src]"))) {
    const r = await load(img.getAttribute("src"));
    if (r) img.setAttribute("src", `data:${header(r, "content-type") || "image/png"};base64,${base64(r.body)}`);
  }
  // the page's own <base>, if any, would fight ours
  doc.querySelectorAll("base, meta[http-equiv]").forEach((el) => el.remove());
  const doctype = doc.doctype ? "<!doctype html>" : "";
  const html = doc.documentElement.outerHTML;
  return doctype + html.replace(/<head(\s[^>]*)?>/i, (m) => m + head(path));
}
