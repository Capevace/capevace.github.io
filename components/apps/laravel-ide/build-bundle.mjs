#!/usr/bin/env node
// Builds the Laravel IDE's runtime files into public/apps/laravel-ide/:
//
//   php.js           PHP 8.4 for the web (Emscripten glue, asyncify build) from
//                    @php-wasm/web-8-4 (WordPress Playground, GPL-2.0-or-later)
//   php.wasm.gz      its WebAssembly binary, gzipped (unpacked in the browser)
//   laravel.pack.gz  the demo app (./template) + its vendor/ (composer install
//                    --no-dev, trimmed, comments stripped) + a migrated and
//                    seeded database/database.sqlite
//
// and writes ./bundle.ts (versions, sizes, cache-busting hash).
//
// Needs php (8.3+), composer and npm on PATH, and network access (Packagist
// and the npm registry; at build time only, the browser never talks to them).
//
//   node components/apps/laravel-ide/build-bundle.mjs
//
// The demo's packages come from data/projects.ts (every PHP/Laravel project),
// written to template/database/seeders/packages.json on each build.
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const PHP_WASM_VERSION = "3.1.68";
const PHP_MINOR = "8-4";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../..");
const template = path.join(here, "template");
const out = path.join(root, "public/apps/laravel-ide");
const work = fs.mkdtempSync(path.join(os.tmpdir(), "laravel-ide-"));
const app = path.join(work, "app");

const run = (cmd, args, cwd = app) => execFileSync(cmd, args, { cwd, stdio: ["ignore", "inherit", "inherit"] });
const log = (s) => console.log(`\n▸ ${s}`);

// ── 1. demo data from the site's project list ────────────────────────────
log("packages.json from data/projects.ts");
{
  const { projectsData } = await import(path.join(root, "data/projects.ts"));
  const rows = projectsData
    .filter((p) => /\b(PHP|Laravel)\b/.test(p.technology ?? "") && p.githubUrl)
    .map((p) => ({
      name: p.name,
      type: p.type,
      technology: p.technology,
      description: p.description,
      github_url: p.githubUrl ?? null,
      url: p.publicUrl ?? null,
      install: p.install ?? null,
      stars: p.stars ?? 0,
      released_on: /^\d{4}-\d{2}$/.test(p.date) ? `${p.date}-01` : null,
    }));
  fs.writeFileSync(path.join(template, "database/seeders/packages.json"), JSON.stringify(rows, null, 4) + "\n");
  console.log(`  ${rows.length} packages`);
}

// ── 2. the Laravel app ───────────────────────────────────────────────────
log(`composer install in ${app}`);
fs.cpSync(template, app, { recursive: true });
run("composer", ["install", "--no-dev", "--no-scripts", "--no-interaction", "--prefer-dist", "--optimize-autoloader", "--no-progress"]);

for (const d of [
  "bootstrap/cache",
  "storage/app/private",
  "storage/app/public",
  "storage/framework/cache/data",
  "storage/framework/sessions",
  "storage/framework/views",
  "storage/logs",
]) {
  fs.mkdirSync(path.join(app, d), { recursive: true });
}
// A fresh key per build. It ships to every visitor, so it protects nothing:
// the whole app runs on their machine anyway.
const envPath = path.join(app, ".env");
fs.writeFileSync(envPath, fs.readFileSync(envPath, "utf8").replace(/^APP_KEY=.*$/m, `APP_KEY=base64:${randomBytes(32).toString("base64")}`));

log("package:discover, migrate --seed");
run("php", ["artisan", "package:discover", "--no-ansi"]);
fs.writeFileSync(path.join(app, "database/database.sqlite"), "");
run("php", ["artisan", "migrate", "--seed", "--force", "--no-ansi"]);
fs.rmSync(path.join(app, "storage/logs/laravel.log"), { force: true });

// ── 3. trim vendor/ ──────────────────────────────────────────────────────
log("trim vendor/");
const vendor = path.join(app, "vendor");
const DROP_DIRS = new Set(["tests", "Tests", "test", "Test", "docs", "doc", ".github", "bin"]);
const DROP_FILE = /^(readme|changelog|upgrade|contributing|code_of_conduct|security|history|news)(\.\w+)?$|\.(md|markdown|rst|dist|neon|xml\.dist)$|^(phpunit\.xml|phpstan.*|psalm.*|\.php-cs-fixer.*|\.gitattributes|\.gitignore|\.editorconfig|Makefile|infection\.json.*|rector\.php)$/i;
let dropped = 0;
const walk = (dir, rel = "") => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) {
      // keep Laravel's testing helpers (Foundation/Testing), drop packages' own test suites
      if (DROP_DIRS.has(e.name) && !r.includes("Illuminate/Foundation/Testing") && !r.includes("Illuminate/Testing")) {
        fs.rmSync(p, { recursive: true });
        dropped++;
      } else walk(p, r);
    } else if (DROP_FILE.test(e.name) && !/^license/i.test(e.name)) {
      fs.rmSync(p);
      dropped++;
    }
  }
};
walk(vendor);
// Carbon's 800 translations: English is enough for diffForHumans()
const carbonLang = path.join(vendor, "nesbot/carbon/src/Carbon/Lang");
for (const f of fs.readdirSync(carbonLang)) if (!/^en(_US)?\.php$/.test(f)) fs.rmSync(path.join(carbonLang, f)), dropped++;
// Composer loads autoload_static.php; the classmap file is the same data again
fs.rmSync(path.join(vendor, "composer/autoload_classmap.php"));
console.log(`  dropped ${dropped + 1} files/dirs`);

// Strip comments and whitespace from vendor PHP (php_strip_whitespace): about
// half the size. Blade templates and stubs keep their formatting.
log("strip vendor PHP");
const stripScript = path.join(work, "strip.php");
fs.writeFileSync(
  stripScript,
  `<?php
$it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($argv[1], FilesystemIterator::SKIP_DOTS));
$n = 0; $before = 0; $after = 0;
foreach ($it as $f) {
    $p = $f->getPathname();
    if (!str_ends_with($p, '.php') || str_ends_with($p, '.blade.php')) continue;
    $src = file_get_contents($p);
    $min = php_strip_whitespace($p);
    if ($min === '' && trim($src) !== '') continue;
    $before += strlen($src); $after += strlen($min); $n++;
    file_put_contents($p, $min);
}
printf("  %d files, %.1f MB -> %.1f MB\\n", $n, $before / 1e6, $after / 1e6);
`,
);
run("php", [stripScript, vendor]);

// ── 4. pack ──────────────────────────────────────────────────────────────
// Format: "LVPK" u32le(headerLength) JSON([[path, size], ...]) then the file
// bytes back to back. Directories are entries with size -1.
log("pack");
const SKIP = /^(storage\/logs\/.+|storage\/framework\/(sessions|views|cache\/data)\/.+|node_modules\/.*)$/;
const entries = [];
const blobs = [];
const collect = (dir, rel = "") => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (SKIP.test(r)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      entries.push([r, -1]);
      collect(p, r);
    } else if (e.isFile()) {
      const b = fs.readFileSync(p);
      entries.push([r, b.length]);
      blobs.push(b);
    }
  }
};
collect(app);
const header = Buffer.from(JSON.stringify(entries));
const lenBuf = Buffer.alloc(4);
lenBuf.writeUInt32LE(header.length);
const pack = Buffer.concat([Buffer.from("LVPK"), lenBuf, header, ...blobs]);
const packGz = zlib.gzipSync(pack, { level: 9 });
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "laravel.pack.gz"), packGz);
const fileCount = entries.filter((e) => e[1] >= 0).length;

// ── 5. PHP for the web ───────────────────────────────────────────────────
log(`@php-wasm/web-${PHP_MINOR}@${PHP_WASM_VERSION}`);
run("npm", ["pack", `@php-wasm/web-${PHP_MINOR}@${PHP_WASM_VERSION}`, "--silent"], work);
const tgz = fs.readdirSync(work).find((f) => f.endsWith(".tgz"));
fs.mkdirSync(path.join(work, "phpwasm"));
run("tar", ["xzf", path.join(work, tgz), "-C", path.join(work, "phpwasm")], work);
const pkg = path.join(work, "phpwasm/package");
const asyncify = path.join(pkg, "asyncify");
const wasmDir = fs.readdirSync(asyncify).find((d) => /^\d+_\d+_\d+$/.test(d));
const phpVersion = wasmDir.replace(/_/g, ".");
const glue = fs.readFileSync(path.join(asyncify, `php_${PHP_MINOR.replace("-", "_")}.js`), "utf8");
const wasm = fs.readFileSync(path.join(asyncify, wasmDir, `php_${PHP_MINOR.replace("-", "_")}.wasm`));
const wasmGz = zlib.gzipSync(wasm, { level: 9 });
fs.writeFileSync(path.join(out, "php.js"), `// @php-wasm/web-${PHP_MINOR} ${PHP_WASM_VERSION} (asyncify) - GPL-2.0-or-later - see NOTICE.txt\n${glue}`);
fs.writeFileSync(path.join(out, "php.wasm.gz"), wasmGz);
fs.copyFileSync(path.join(pkg, "LICENSE"), path.join(out, "LICENSE-php-wasm.txt"));
fs.copyFileSync(path.join(vendor, "laravel/framework/LICENSE.md"), path.join(out, "LICENSE-laravel.txt"));

// ── 6. bundle.ts ─────────────────────────────────────────────────────────
const laravelVersion = JSON.parse(fs.readFileSync(path.join(vendor, "composer/installed.json"), "utf8")).packages.find(
  (p) => p.name === "laravel/framework",
).version_normalized;
const hash = createHash("sha256").update(packGz).update(wasmGz).update(glue).digest("hex").slice(0, 10);
const gzOf = (b) => zlib.gzipSync(b, { level: 9 }).length;
fs.writeFileSync(
  path.join(here, "bundle.ts"),
  `// Generated by build-bundle.mjs - do not edit.
export const BUNDLE = {
  hash: ${JSON.stringify(hash)},
  php: ${JSON.stringify(phpVersion)},
  laravel: ${JSON.stringify(laravelVersion.replace(/\.0$/, ""))},
  phpWasm: ${JSON.stringify(PHP_WASM_VERSION)},
  files: ${fileCount},
  /** bytes as served (gzip files) and unpacked */
  wasmGz: ${wasmGz.length},
  wasm: ${wasm.length},
  packGz: ${packGz.length},
  pack: ${pack.length},
  glue: ${Buffer.byteLength(glue)},
  glueGz: ${gzOf(Buffer.from(glue))},
} as const;
`,
);

console.log(`
  php.wasm.gz      ${(wasmGz.length / 1e6).toFixed(2)} MB  (${(wasm.length / 1e6).toFixed(2)} MB unpacked, PHP ${phpVersion})
  php.js           ${(Buffer.byteLength(glue) / 1e3).toFixed(0)} KB  (${(gzOf(Buffer.from(glue)) / 1e3).toFixed(0)} KB gzip)
  laravel.pack.gz  ${(packGz.length / 1e6).toFixed(2)} MB  (${(pack.length / 1e6).toFixed(2)} MB unpacked, ${fileCount} files, Laravel ${laravelVersion})
  hash ${hash}
`);
fs.rmSync(work, { recursive: true, force: true });
