// Static server for dist/ that behaves like GitHub Pages, for the e2e tests:
// /about redirects to /about/, directories serve their index.html, unknown
// paths get 404.html with a 404 status, text is gzipped and byte ranges work
// like on Pages. (`vite preview` instead answers
// /about with the home page's HTML, which isn't what visitors get.)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = path.resolve(process.argv[2] ?? "dist");
const port = Number(process.argv[3] ?? 4173);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
  ".webm": "video/webm", ".mp4": "video/mp4", ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".md": "text/markdown; charset=utf-8",
  ".xml": "application/xml", ".wasm": "application/wasm", ".glb": "model/gltf-binary", ".bin": "application/octet-stream",
};

http
  .createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    let rel = decodeURIComponent(url.pathname);
    let file = path.join(root, rel);
    if (!file.startsWith(root)) return void res.writeHead(403).end();
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      if (!rel.endsWith("/")) return void res.writeHead(301, { Location: rel + "/" + url.search }).end();
      file = path.join(file, "index.html");
    }
    let status = 200;
    if (!fs.existsSync(file)) {
      status = 404;
      file = path.join(root, "404.html");
    }
    const type = TYPES[path.extname(file)] ?? "application/octet-stream";
    // byte ranges, like Pages: Safari only plays video from servers that do them
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "");
    if (range && status === 200) {
      const size = fs.statSync(file).size;
      const start = range[1] ? Number(range[1]) : size - Number(range[2]);
      const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      res.writeHead(206, { "Content-Type": type, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": end - start + 1, "Accept-Ranges": "bytes" });
      return void fs.createReadStream(file, { start, end }).pipe(res);
    }
    const gzip = /text|javascript|json|svg|xml|wasm/.test(type) && /\bgzip\b/.test(req.headers["accept-encoding"] ?? "");
    res.writeHead(status, { "Content-Type": type, "Accept-Ranges": "bytes", ...(gzip ? { "Content-Encoding": "gzip", Vary: "Accept-Encoding" } : {}) });
    const body = fs.createReadStream(file);
    if (gzip) body.pipe(zlib.createGzip({ level: 6 })).pipe(res);
    else body.pipe(res);
  })
  .listen(port, () => console.log(`serving ${root} on http://localhost:${port}`));
