// Static server for dist/ that behaves like GitHub Pages, for the e2e tests:
// /about redirects to /about/, directories serve their index.html, unknown
// paths get 404.html with a 404 status. (`vite preview` instead answers
// /about with the home page's HTML, which isn't what visitors get.)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] ?? "dist");
const port = Number(process.argv[3] ?? 4173);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
  ".webm": "video/webm", ".mp4": "video/mp4", ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".txt": "text/plain",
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
    res.writeHead(status, { "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  })
  .listen(port, () => console.log(`serving ${root} on http://localhost:${port}`));
