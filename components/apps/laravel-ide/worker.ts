/// <reference lib="webworker" />
// The PHP side of the Laravel IDE: PHP 8.4 compiled to WebAssembly
// (@php-wasm, WordPress Playground) with the Laravel app unpacked into its
// in-memory filesystem at /app. Serves HTTP requests to the app, runs artisan
// commands and PHP snippets, and reports files that PHP changed. One request
// at a time; everything stays inside this worker.
import { loadPHPRuntime, PHP, PHPRequestHandler, setPhpIniEntries } from "@php-wasm/universal";
import consolePhp from "./php/console.php?raw";
import type { Call, FileMap, FromWorker, HttpRequest, HttpResponse, Overrides, ToWorker } from "./protocol";

const ROOT = "/app";
const DB = "database/database.sqlite";
const CONSOLE = "/internal/ide/console.php";
/** not part of the project tree: dependencies and framework caches */
const HIDDEN = /^(vendor|node_modules|storage\/framework|bootstrap\/cache)(\/|$)/;
const BINARY = /\.(sqlite|sqlite3|db|ico|png|jpe?g|gif|webp|woff2?|ttf|zip|gz|phar)$/i;

let php: PHP | null = null;
let handler: PHPRequestHandler | null = null;
let pack: Uint8Array | null = null;
/** last known contents of the project files, to report what PHP changed */
let known = new Map<string, string | null>();
let dbHash = 0;

const post = (m: FromWorker, transfer: Transferable[] = []) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(m, transfer);
const fatal = new TextDecoder("utf-8", { fatal: true });

// ── bundle ───────────────────────────────────────────────────────────────
/** "LVPK" u32le(headerLength) JSON([[path, size | -1 for dirs]]) bytes… (see build-bundle.mjs) */
function* entries(data: Uint8Array): Generator<[string, Uint8Array | null]> {
  if (String.fromCharCode(...data.subarray(0, 4)) !== "LVPK") throw new Error("not a Laravel IDE bundle");
  const len = new DataView(data.buffer, data.byteOffset).getUint32(4, true);
  const list = JSON.parse(new TextDecoder().decode(data.subarray(8, 8 + len))) as [string, number][];
  let off = 8 + len;
  for (const [p, size] of list) {
    if (size < 0) yield [p, null];
    else {
      yield [p, data.subarray(off, off + size)];
      off += size;
    }
  }
}

function asText(path: string, bytes: Uint8Array): string | null {
  if (BINARY.test(path) || bytes.includes(0)) return null;
  try {
    return fatal.decode(bytes);
  } catch {
    return null;
  }
}

function unpack(p: PHP) {
  const defaults: FileMap = {};
  const vendor = new Set<string>();
  if (p.fileExists(ROOT)) p.rmdir(ROOT, { recursive: true });
  p.mkdir(ROOT);
  for (const [rel, bytes] of entries(pack!)) {
    const abs = `${ROOT}/${rel}`;
    if (!bytes) {
      p.mkdir(abs);
      continue;
    }
    p.writeFile(abs, bytes);
    if (rel.startsWith("vendor/")) {
      const m = /^vendor\/([^/]+\/[^/]+)\//.exec(rel);
      if (m && m[1] !== "composer/") vendor.add(m[1]);
    } else if (!HIDDEN.test(rel)) defaults[rel] = asText(rel, bytes);
  }
  return { defaults, vendor: [...vendor].filter((v) => !v.startsWith("composer/")).sort() };
}

function dirOf(path: string) {
  return path.slice(0, path.lastIndexOf("/"));
}

function applyOverrides(p: PHP, overrides: Overrides, db: Uint8Array | null) {
  for (const [rel, content] of Object.entries(overrides)) {
    const abs = `${ROOT}/${rel}`;
    if (content === null) {
      if (p.isFile(abs)) p.unlink(abs);
    } else {
      p.mkdirTree(dirOf(abs));
      p.writeFile(abs, content);
    }
  }
  if (db && db.length) p.writeFile(`${ROOT}/${DB}`, db);
}

/** every project file (not vendor/ or caches) */
function scan(p: PHP): Map<string, string | null> {
  const out = new Map<string, string | null>();
  const walk = (rel: string) => {
    for (const name of p.listFiles(rel ? `${ROOT}/${rel}` : ROOT)) {
      const r = rel ? `${rel}/${name}` : name;
      if (HIDDEN.test(r)) continue;
      const abs = `${ROOT}/${r}`;
      if (p.isDir(abs)) walk(r);
      else if (BINARY.test(r) || /-journal$|-wal$|-shm$/.test(r)) out.set(r, null);
      else out.set(r, asText(r, p.readFileAsBuffer(abs)));
    }
  };
  walk("");
  return out;
}

/** tell the IDE about files PHP created, changed or removed */
function reportChanges() {
  if (!php) return;
  const now = scan(php);
  const files: FileMap = {};
  const deleted: string[] = [];
  let any = false;
  for (const [k, v] of now) {
    if (!known.has(k) || (v !== null && known.get(k) !== v)) {
      files[k] = v;
      any = true;
    }
  }
  for (const k of known.keys()) {
    if (!now.has(k)) {
      deleted.push(k);
      any = true;
    }
  }
  known = now;
  if (any) post({ type: "changed", files, deleted });
}

function hash(b: Uint8Array) {
  let h = 0x811c9dc5 ^ b.length;
  for (let i = 0; i < b.length; i += 7) h = Math.imul(h ^ b[i], 0x01000193);
  return h >>> 0;
}

/** send the SQLite file to the IDE if it changed (it persists it) */
function reportDb() {
  if (!php || !php.isFile(`${ROOT}/${DB}`)) return;
  const bytes = php.readFileAsBuffer(`${ROOT}/${DB}`);
  const h = hash(bytes);
  if (h === dbHash) return;
  dbHash = h;
  const copy = bytes.slice();
  post({ type: "db", bytes: copy }, [copy.buffer]);
}

// ── PHP ──────────────────────────────────────────────────────────────────
async function boot(msg: Extract<ToWorker, { type: "init" }>) {
  const t0 = performance.now();
  // @php-wasm's Emscripten glue (public/apps/laravel-ide/php.js), self-hosted
  const glue = await import(/* @vite-ignore */ msg.glueUrl);
  const wasm = msg.wasm;
  const runtime = () =>
    loadPHPRuntime(glue, {
      instantiateWasm(info: WebAssembly.Imports, receive: (i: WebAssembly.Instance, m: WebAssembly.Module) => void) {
        WebAssembly.instantiate(wasm, info).then((inst) => receive(inst, wasm));
        return {};
      },
      // no network: PHP's sockets would go nowhere anyway
      websocket: {
        decorator: (Base: new () => object) =>
          class extends Base {
            constructor() {
              try {
                super();
              } catch {
                /* */
              }
            }
            send() {
              return null;
            }
          },
      },
    });
  php = new PHP(await runtime());
  // A fresh runtime every so often keeps wasm memory from creeping up
  // (the filesystem is carried over).
  php.enableRuntimeRotation({ recreateRuntime: runtime, maxRequests: 200 });
  pack = msg.pack;

  // Opcache keeps vendor/ compiled; the app's own files are read fresh on
  // every request so edits show up at once.
  php.mkdirTree("/internal/shared");
  php.mkdirTree("/internal/ide");
  php.writeFile(CONSOLE, consolePhp);
  php.writeFile(
    "/internal/shared/opcache-blacklist.txt",
    ["app", "routes", "config", "bootstrap", "database", "resources", "storage", "public", "lang"].map((d) => `${ROOT}/${d}/`).join("\n"),
  );
  await setPhpIniEntries(php, {
    "opcache.blacklist_filename": "/internal/shared/opcache-blacklist.txt",
    "opcache.revalidate_freq": "0",
    "opcache.max_accelerated_files": "8000",
    memory_limit: "256M",
    display_errors: "0",
    "date.timezone": "UTC",
  });

  const { defaults, vendor } = unpack(php);
  applyOverrides(php, msg.overrides, msg.db);
  known = scan(php);
  dbHash = php.isFile(`${ROOT}/${DB}`) ? hash(php.readFileAsBuffer(`${ROOT}/${DB}`)) : 0;
  handler = makeHandler(php);
  const files: FileMap = Object.fromEntries(known);
  post({ type: "ready", files, defaults, vendor, ms: performance.now() - t0 });
}

function makeHandler(p: PHP) {
  return new PHPRequestHandler({
    php: p,
    documentRoot: `${ROOT}/public`,
    absoluteUrl: "http://localhost",
    // like `php artisan serve`: files in public/ as-is, everything else to index.php
    getFileNotFoundAction: () => ({ type: "internal-redirect", uri: "/index.php" }),
  });
}

async function request(req: HttpRequest): Promise<HttpResponse> {
  const t0 = performance.now();
  try {
    const res = await handler!.request({
      method: req.method as "GET",
      url: req.url,
      headers: req.headers,
      body: req.body,
    });
    return { status: res.httpStatusCode, headers: res.headers, body: res.bytes, errors: res.errors, ms: performance.now() - t0 };
  } catch (e) {
    const r = (e as { response?: { httpStatusCode: number; headers: Record<string, string[]>; bytes: Uint8Array; errors: string } }).response;
    if (r) return { status: r.httpStatusCode, headers: r.headers, body: r.bytes, errors: r.errors, ms: performance.now() - t0 };
    throw e;
  }
}

/** `php artisan …` (mode artisan) or a tinker-style snippet (mode eval), see php/console.php */
async function runConsole(input: { mode: "artisan"; argv: string[] } | { mode: "eval"; code: string }) {
  const t0 = performance.now();
  const p = php!;
  p.writeFile("/tmp/ide-console.json", JSON.stringify(input));
  if (p.isFile("/tmp/ide-console.status")) p.unlink("/tmp/ide-console.status");
  let output = "";
  let errors = "";
  try {
    const res = await p.run({ scriptPath: CONSOLE });
    output = res.text;
    errors = res.errors;
  } catch (e) {
    const r = (e as { response?: { text: string; errors: string } }).response;
    if (!r) throw e;
    output = r.text;
    errors = r.errors;
  }
  const status = p.isFile("/tmp/ide-console.status") ? Number(p.readFileAsText("/tmp/ide-console.status")) || 0 : 255;
  if (errors.trim()) output += (output && !output.endsWith("\n") ? "\n" : "") + `\x1b[31m${errors.trim()}\x1b[39m\n`;
  else if (status === 255 && !output.trim()) output += "\x1b[31mStopped without output (a PHP fatal error or exit()).\x1b[39m\n";
  return { output, status, ms: performance.now() - t0 };
}

function artisan(args: string[]) {
  const argv = ["artisan", ...args];
  if (!argv.includes("-n") && !argv.includes("--no-interaction")) argv.push("--no-interaction");
  return runConsole({ mode: "artisan", argv });
}

// ── messages ─────────────────────────────────────────────────────────────
async function handle(call: Call): Promise<unknown> {
  const p = php!;
  switch (call.type) {
    case "request": {
      const res = await request(call.req);
      reportChanges();
      if (call.req.method !== "GET" && call.req.method !== "HEAD") reportDb();
      return res;
    }
    case "artisan": {
      const r = await artisan(call.args);
      reportChanges();
      reportDb();
      return r;
    }
    case "eval": {
      const r = await runConsole({ mode: "eval", code: call.code });
      reportChanges();
      reportDb();
      return r;
    }
    case "write": {
      const abs = `${ROOT}/${call.path}`;
      p.mkdirTree(dirOf(abs));
      p.writeFile(abs, call.content);
      known.set(call.path, call.content);
      return null;
    }
    case "delete": {
      const abs = `${ROOT}/${call.path}`;
      if (p.isFile(abs)) p.unlink(abs);
      known.delete(call.path);
      return null;
    }
    case "reset": {
      const { defaults } = unpack(p);
      known = scan(p);
      dbHash = 0;
      handler = makeHandler(p);
      return defaults;
    }
  }
}

// one call at a time: PHP is single-threaded
let queue: Promise<unknown> = Promise.resolve();

self.onmessage = (e: MessageEvent<ToWorker>) => {
  const msg = e.data;
  if (msg.type === "init") {
    boot(msg).catch((err) => post({ type: "fatal", message: err instanceof Error ? err.message : String(err) }));
    return;
  }
  const { id } = msg;
  queue = queue.then(async () => {
    try {
      if (!php) throw new Error("PHP isn't running");
      const value = await handle(msg);
      const transfer = value && typeof value === "object" && "body" in value ? [(value as HttpResponse).body.buffer] : [];
      post({ type: "result", id, ok: true, value }, transfer as Transferable[]);
    } catch (err) {
      post({ type: "result", id, ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });
};
