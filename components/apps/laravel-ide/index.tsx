// Laravel IDE for MateffyOS: a real Laravel app running on PHP compiled to
// WebAssembly, entirely in this browser tab. Edit its files in CodeMirror and
// the preview (a sandboxed iframe fed by the app's HTTP responses) reloads;
// run `php artisan` or PHP snippets in the console. PHP (@php-wasm from
// WordPress Playground) and the Laravel bundle are self-hosted under
// /apps/laravel-ide/ and only downloaded when this window opens (see
// build-bundle.mjs); PHP runs in a Web Worker (./worker.ts). Edits and the
// SQLite database are saved in IndexedDB on this device (./store.ts).
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { EditorState } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import { BUNDLE } from "./bundle";
import { ConsolePane, type Entry, type Mode } from "./Console";
import { makeState, makeView } from "./editor";
import { FileTree } from "./FileTree";
import { buildDocument, header, localPath, ORIGIN } from "./preview";
import type { FileMap, HttpResponse, Overrides } from "./protocol";
import { loadAssets, Php, type Assets } from "./runtime";
import { clearSaved, loadSaved, readUi, saveDb, saveOverrides, writeUi, type Ui } from "./store";
import "./laravel-ide.css";

type Phase = { state: "loading"; loaded: number; total: number } | { state: "booting" } | { state: "ready" } | { state: "error"; message: string };
type Pane = "files" | "code" | "preview" | "console";
type Nav = { method: string; url: string; fields?: [string, string][]; headers?: Record<string, string>; body?: Uint8Array };

const MAX_ENTRIES = 300;
/** files that are not persisted as edits (logs, the database file itself) */
const EPHEMERAL = /^(storage\/|database\/.*\.sqlite)/;
const START_FILE = "routes/web.php";

const fmtMs = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);
const fmtMb = (n: number) => `${(n / 1e6).toFixed(1)} MB`;
const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** "make:model Post -m" → ["make:model", "Post", "-m"] (quotes group) */
function splitArgs(s: string) {
  const out: string[] = [];
  const re = /"((?:[^"\\]|\\.)*)"|'([^']*)'|(\S+)/g;
  for (let m; (m = re.exec(s)); ) out.push(m[1] !== undefined ? m[1].replace(/\\(.)/g, "$1") : (m[2] ?? m[3]));
  return out;
}

const STATUS_TEXT: Record<number, string> = { 200: "OK", 201: "Created", 204: "No Content", 302: "Found", 404: "Not Found", 405: "Method Not Allowed", 419: "Page Expired", 422: "Unprocessable", 500: "Server Error" };

export default function App({ active }: { active: boolean; close: () => void }) {
  const ui = useMemo(readUi, []);
  const rootRef = useRef<HTMLDivElement>(null);
  const editorHost = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const phpRef = useRef<Php | null>(null);
  const assetsRef = useRef<Assets | null>(null);

  const [phase, setPhase] = useState<Phase>({ state: "loading", loaded: 0, total: BUNDLE.wasmGz + BUNDLE.packGz });
  const [files, setFiles] = useState<FileMap>({});
  const filesRef = useRef<FileMap>({});
  const defaultsRef = useRef<FileMap>({});
  const [vendor, setVendor] = useState<string[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [tabs, setTabs] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(["app", "app/Http", "app/Http/Controllers", "app/Models", "routes", "resources", "resources/views"]));
  const [dirtyTick, setDirtyTick] = useState(0);

  // preview
  const [doc, setDoc] = useState<string | null>(null);
  const [docKey, setDocKey] = useState(0);
  const [address, setAddress] = useState(ui.url ?? "/");
  const urlRef = useRef(ui.url ?? "/");
  const histRef = useRef<string[]>([]);
  const [canBack, setCanBack] = useState(false);
  const [navBusy, setNavBusy] = useState(false);
  const [resp, setResp] = useState<{ status: number; ms: number } | null>(null);
  const [autoReload, setAutoReload] = useState(ui.autoReload ?? true);

  // console
  const [entries, setEntries] = useState<Entry[]>([]);
  const entryId = useRef(0);
  const [mode, setMode] = useState<Mode>(ui.mode ?? "artisan");
  const [consoleBusy, setConsoleBusy] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(ui.console ?? true);

  // layout
  const [size, setSize] = useState({ w: 1000, h: 700 });
  const [pane, setPane] = useState<Pane>("preview");
  const [ratio, setRatio] = useState(0.5);
  const [newPath, setNewPath] = useState<string | null>(null);
  const [status, setStatus] = useState("Starting…");

  const narrow = size.w < 760;

  const print = useCallback((kind: Entry["kind"], text: string) => {
    setEntries((es) => [...es, { id: ++entryId.current, kind, text }].slice(-MAX_ENTRIES));
  }, []);

  // ── size ────────────────────────────────────────────────────────────────
  useLayoutEffect(() => {
    const el = rootRef.current!;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // ── persistence ─────────────────────────────────────────────────────────
  const saveTimer = useRef(0);
  /** the edits on top of the bundled app (text, or null = deleted) */
  const overridesNow = (): Overrides => {
    const f = filesRef.current;
    const d = defaultsRef.current;
    const o: Overrides = {};
    for (const [p, v] of Object.entries(f)) if (v !== null && !EPHEMERAL.test(p) && d[p] !== v) o[p] = v;
    for (const p of Object.keys(d)) if (!(p in f) && !EPHEMERAL.test(p)) o[p] = null;
    return o;
  };
  const persist = useCallback(() => {
    clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => void saveOverrides(overridesNow()), 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const lastDb = useRef<Uint8Array | null>(null);

  useEffect(() => {
    writeUi({ file: current ?? undefined, url: address, open: tabs, console: consoleOpen, mode, autoReload } satisfies Ui);
  }, [current, address, tabs, consoleOpen, mode, autoReload]);

  // ── editor ──────────────────────────────────────────────────────────────
  const states = useRef(new Map<string, EditorState>());
  const shown = useRef<string | null>(null);
  const dirty = useRef(new Set<string>());
  const flushTimer = useRef(0);
  const editorCb = useRef({ onChange: (_p: string, _d: string) => {}, onSave: () => {} });

  useEffect(() => {
    const view = makeView(editorHost.current!);
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  /** show `path` in the editor (keeping the state of the file we leave) */
  const showFile = useCallback((path: string | null) => {
    const view = viewRef.current;
    if (!view) return;
    if (shown.current && shown.current !== path) states.current.set(shown.current, view.state);
    if (!path || filesRef.current[path] == null) {
      shown.current = null;
      return;
    }
    let st = states.current.get(path);
    if (!st || st.doc.toString() !== filesRef.current[path]) {
      st = makeState(path, filesRef.current[path] ?? "", editorCb);
      states.current.set(path, st);
    }
    if (view.state !== st) view.setState(st);
    shown.current = path;
  }, []);

  useEffect(() => showFile(current), [current, showFile, dirtyTick]);

  const openFile = useCallback(
    (path: string) => {
      setCurrent(path);
      setTabs((t) => (t.includes(path) ? t : [...t, path].slice(-8)));
      if (narrow) setPane("code");
    },
    [narrow],
  );

  // ── preview ─────────────────────────────────────────────────────────────
  const flushRef = useRef<() => Promise<void>>(async () => {});

  const navigate = useCallback(
    async (nav: Nav, push = true) => {
      const php = phpRef.current;
      if (!php || php.dead) return;
      await flushRef.current();
      setNavBusy(true);
      let method = nav.method.toUpperCase();
      let url = nav.url || "/";
      if (!url.startsWith("/")) url = "/" + url;
      let body = nav.body;
      const headers: Record<string, string> = { accept: "text/html,application/xhtml+xml,*/*;q=0.8", referer: ORIGIN + urlRef.current, ...nav.headers };
      if (nav.fields) {
        const q = new URLSearchParams(nav.fields).toString();
        if (method === "GET") url = url.split("?")[0] + (q ? `?${q}` : "");
        else {
          body = new TextEncoder().encode(q);
          headers["content-type"] = "application/x-www-form-urlencoded";
        }
      }
      try {
        let res: HttpResponse | null = null;
        let total = 0;
        for (let hop = 0; hop < 10; hop++) {
          res = await php.request({ method, url, headers, body });
          total += res.ms;
          if (res.errors.trim()) print("out", `\x1b[33m${method} ${url}\x1b[39m\n${res.errors.trim()}\n`);
          const loc = header(res, "location");
          if (res.status >= 300 && res.status < 400 && loc) {
            const next = localPath(loc, url);
            if (next === null) break;
            if (res.status !== 307 && res.status !== 308) {
              method = "GET";
              body = undefined;
              delete headers["content-type"];
            }
            headers.referer = ORIGIN + url;
            url = next;
            continue;
          }
          break;
        }
        const r = res!;
        const html = await buildDocument(r, url, (p) => php.request({ method: "GET", url: p }).catch(() => null));
        if (push && urlRef.current !== url) {
          histRef.current = [...histRef.current, urlRef.current].slice(-50);
          setCanBack(true);
        }
        urlRef.current = url;
        setAddress(url);
        setResp({ status: r.status, ms: total });
        setDoc(html);
        setDocKey((k) => k + 1);
        if (narrow) setPane("preview");
      } catch (e) {
        print("out", `\x1b[31m${method} ${url} failed: ${e instanceof Error ? e.message : String(e)}\x1b[39m\n`);
      } finally {
        setNavBusy(false);
      }
    },
    [print, narrow],
  );

  const reload = useCallback(() => navigate({ method: "GET", url: urlRef.current }, false), [navigate]);
  const back = useCallback(() => {
    const prev = histRef.current.pop();
    setCanBack(histRef.current.length > 0);
    if (prev !== undefined) void navigate({ method: "GET", url: prev }, false);
  }, [navigate]);

  // messages from the preview's bridge script
  useEffect(() => {
    const onMsg = async (e: MessageEvent) => {
      const frame = frameRef.current;
      if (!frame || e.source !== frame.contentWindow) return;
      const d = e.data;
      if (!d || d.lvide !== 1) return;
      if (d.type === "nav") void navigate({ method: String(d.method), url: String(d.url), fields: Array.isArray(d.fields) ? d.fields : undefined });
      else if (d.type === "external" && /^https?:\/\//.test(String(d.url))) window.open(String(d.url), "_blank", "noopener,noreferrer");
      else if (d.type === "fetch") {
        const php = phpRef.current;
        const reply = (m: Record<string, unknown>, transfer: Transferable[] = []) =>
          frame.contentWindow?.postMessage({ lvide: 1, type: "fetched", id: d.id, ...m }, "*", transfer);
        if (!php) return reply({ error: "PHP isn't running" });
        try {
          await flushRef.current();
          const r = await php.request({
            method: String(d.method),
            url: String(d.url),
            headers: { referer: ORIGIN + urlRef.current, ...(d.headers ?? {}) },
            body: d.body ? new Uint8Array(d.body) : undefined,
          });
          const hs: [string, string][] = [];
          for (const [k, vs] of Object.entries(r.headers)) for (const v of vs) hs.push([k, v]);
          const buf = r.body.slice().buffer;
          reply({ status: r.status, headers: hs, body: buf }, [buf]);
        } catch (err) {
          reply({ error: err instanceof Error ? err.message : String(err) });
        }
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [navigate]);

  // ── writing edits to PHP ────────────────────────────────────────────────
  const flush = useCallback(async () => {
    clearTimeout(flushTimer.current);
    const php = phpRef.current;
    if (!php || !dirty.current.size) return false;
    const paths = [...dirty.current];
    dirty.current.clear();
    let any = false;
    for (const p of paths) {
      const content = filesRef.current[p];
      if (typeof content === "string") {
        await php.write(p, content).catch(() => undefined);
        any = true;
      }
    }
    persist();
    return any && paths.some((p) => !EPHEMERAL.test(p));
  }, [persist]);
  flushRef.current = async () => {
    await flush();
  };

  const scheduleFlush = useCallback(() => {
    clearTimeout(flushTimer.current);
    flushTimer.current = window.setTimeout(async () => {
      const changed = await flush();
      if (changed && autoReloadRef.current) void navigate({ method: "GET", url: urlRef.current }, false);
    }, 700);
  }, [flush, navigate]);
  const autoReloadRef = useRef(autoReload);
  autoReloadRef.current = autoReload;

  editorCb.current = {
    onChange: (path, text) => {
      filesRef.current = { ...filesRef.current, [path]: text };
      setFiles(filesRef.current);
      dirty.current.add(path);
      scheduleFlush();
    },
    onSave: () => {
      void flush().then(() => reload());
    },
  };

  // ── PHP worker ──────────────────────────────────────────────────────────
  const startPhp = useCallback(
    async (assets: Assets, overrides: Overrides, db: Uint8Array | null, firstUrl: string) => {
      setPhase({ state: "booting" });
      setStatus("Booting PHP…");
      const php = new Php(assets, overrides, db);
      phpRef.current = php;
      php.onDb = (bytes) => {
        lastDb.current = bytes;
        void saveDb(bytes);
      };
      php.onChanged = (changed, deleted) => {
        const next = { ...filesRef.current, ...changed };
        for (const p of deleted) delete next[p];
        filesRef.current = next;
        setFiles(next);
        // files PHP rewrote (not ones being typed in) show their new text
        for (const p of Object.keys(changed)) if (!dirty.current.has(p)) states.current.delete(p);
        setDirtyTick((n) => n + 1);
        persist();
      };
      php.onCrash = (message) => {
        print("sys", `PHP crashed (${message}). Restarting…`);
        if (assetsRef.current) void startPhp(assetsRef.current, overridesNow(), lastDb.current, urlRef.current);
      };
      try {
        const r = await php.ready;
        defaultsRef.current = r.defaults;
        filesRef.current = r.files;
        setFiles(r.files);
        setVendor(r.vendor);
        setPhase({ state: "ready" });
        setStatus(`PHP ${BUNDLE.php} ready in ${fmtMs(r.ms)}`);
        setEntries((es) =>
          es.length
            ? es
            : [{ id: ++entryId.current, kind: "sys", text: `Laravel ${BUNDLE.laravel} on PHP ${BUNDLE.php} (WebAssembly), running in this tab. Try route:list, migrate:fresh --seed, make:model Post -m or tinker.` }],
        );
        states.current.clear();
        setDirtyTick((n) => n + 1);
        await navigate({ method: "GET", url: firstUrl }, false);
      } catch (e) {
        setPhase({ state: "error", message: e instanceof Error ? e.message : String(e) });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [navigate, persist, print],
  );

  const boot = useCallback(() => {
    let alive = true;
    setPhase({ state: "loading", loaded: 0, total: BUNDLE.wasmGz + BUNDLE.packGz });
    let frame = 0;
    let latest = { loaded: 0, total: 1 };
    Promise.all([
      loadAssets((loaded, total) => {
        latest = { loaded, total };
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (alive) setPhase((p) => (p.state === "loading" ? { state: "loading", ...latest } : p));
        });
      }),
      loadSaved(),
    ])
      .then(([assets, saved]) => {
        if (!alive) return;
        assetsRef.current = assets;
        lastDb.current = saved.db;
        const first = ui.file ?? START_FILE;
        setCurrent(first);
        setTabs(ui.open?.length ? ui.open : [first]);
        void startPhp(assets, saved.overrides, saved.db, ui.url ?? "/");
      })
      .catch((e) => alive && setPhase({ state: "error", message: e instanceof Error ? e.message : String(e) }));
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const stop = boot();
    return () => {
      stop();
      clearTimeout(flushTimer.current);
      clearTimeout(saveTimer.current);
      phpRef.current?.terminate();
      phpRef.current = null;
    };
  }, [boot]);

  // a file that vanished (deleted, reset) can't stay open
  useEffect(() => {
    if (phase.state !== "ready") return;
    setTabs((t) => {
      const kept = t.filter((p) => p in files);
      return kept.length === t.length ? t : kept;
    });
    if (current && !(current in files)) setCurrent(Object.keys(files).includes(START_FILE) ? START_FILE : null);
  }, [files, current, phase.state]);

  // ── console ─────────────────────────────────────────────────────────────
  const runConsole = useCallback(
    async (line: string) => {
      const php = phpRef.current;
      if (!php) return;
      if (mode === "artisan") {
        let args = splitArgs(line);
        if (args[0] === "php") args = args.slice(1);
        if (args[0] === "artisan") args = args.slice(1);
        print("cmd", `$ php artisan ${args.join(" ")}`);
        if (!args.length) args = ["list"];
        if (args[0] === "clear" || args[0] === "cls") return setEntries([]);
        if (args[0] === "tinker") {
          setMode("tinker");
          print("sys", "Tinker-style PHP: each line runs with the app booted (variables don't carry over). `exit` goes back to artisan.");
          return;
        }
        if (args[0] === "serve" || args[0] === "dev" || args[0] === "queue:work" || args[0] === "schedule:work") {
          print("sys", "Not here: the IDE already serves the app (the preview), and there is no long-running process.");
          return;
        }
        setConsoleBusy(true);
        await flush();
        try {
          const r = await php.artisan(args);
          print("out", r.output.replace(/\n+$/, "") + "\n");
          setStatus(`artisan ${args[0]} · exit ${r.status} · ${fmtMs(r.ms)}`);
          if (autoReload && /^(migrate|db:|make:|cache:|config:|route:cache|route:clear|view:|optimize|down|up|key:|storage:)/.test(args[0])) await reload();
        } catch (e) {
          print("out", `\x1b[31m${e instanceof Error ? e.message : String(e)}\x1b[39m\n`);
        } finally {
          setConsoleBusy(false);
        }
      } else {
        print("cmd", `>>> ${line}`);
        if (/^(exit|quit|q)\s*;?$/.test(line)) {
          setMode("artisan");
          return;
        }
        if (/^(php\s+)?(artisan\s+)?tinker$/.test(line)) {
          print("sys", "Already in tinker mode. `exit` goes back to artisan.");
          return;
        }
        if (line === "clear") return setEntries([]);
        setConsoleBusy(true);
        await flush();
        try {
          const r = await php.evaluate(line);
          if (r.output.trim()) print("out", r.output.replace(/\n+$/, "") + "\n");
          setStatus(`tinker · ${fmtMs(r.ms)}`);
        } catch (e) {
          print("out", `\x1b[31m${e instanceof Error ? e.message : String(e)}\x1b[39m\n`);
        } finally {
          setConsoleBusy(false);
        }
      }
    },
    [mode, print, flush, autoReload, reload],
  );

  // ── file actions ────────────────────────────────────────────────────────
  const createFile = async (raw: string) => {
    const php = phpRef.current;
    const path = raw.trim().replace(/^\/+/, "").replace(/\/{2,}/g, "/");
    setNewPath(null);
    if (!php || !path || path.endsWith("/")) return;
    if (/^(vendor|storage\/framework|bootstrap\/cache)(\/|$)/.test(path) || path.split("/").includes("..")) {
      print("sys", `Can't create ${path} there.`);
      return;
    }
    if (!(path in filesRef.current)) {
      const content = path.endsWith(".blade.php") ? "" : path.endsWith(".php") ? "<?php\n\n" : "";
      await php.write(path, content);
      filesRef.current = { ...filesRef.current, [path]: content };
      setFiles(filesRef.current);
      persist();
    }
    const dirs = path.split("/").slice(0, -1);
    setExpanded((s) => new Set([...s, ...dirs.map((_, i) => dirs.slice(0, i + 1).join("/"))]));
    openFile(path);
  };

  const deleteFile = async () => {
    const php = phpRef.current;
    if (!php || !current) return;
    if (!window.confirm(`Delete ${current}?`)) return;
    const path = current;
    dirty.current.delete(path);
    await php.remove(path);
    const next = { ...filesRef.current };
    delete next[path];
    filesRef.current = next;
    states.current.delete(path);
    setFiles(next);
    persist();
    if (autoReload) void reload();
  };

  const revertFile = async () => {
    const php = phpRef.current;
    if (!php || !current) return;
    const orig = defaultsRef.current[current];
    if (typeof orig !== "string") return;
    dirty.current.delete(current);
    await php.write(current, orig);
    filesRef.current = { ...filesRef.current, [current]: orig };
    states.current.delete(current);
    setFiles(filesRef.current);
    setDirtyTick((n) => n + 1);
    persist();
    if (autoReload) void reload();
  };

  const resetAll = async () => {
    const php = phpRef.current;
    if (!php) return;
    if (!window.confirm("Reset the whole app (files and database) to the original demo?")) return;
    clearTimeout(flushTimer.current);
    clearTimeout(saveTimer.current);
    dirty.current.clear();
    await clearSaved();
    const defaults = await php.reset();
    lastDb.current = null;
    defaultsRef.current = defaults;
    filesRef.current = { ...defaults };
    states.current.clear();
    setFiles(filesRef.current);
    histRef.current = [];
    setCanBack(false);
    setCurrent(START_FILE);
    setTabs([START_FILE]);
    setDirtyTick((n) => n + 1);
    print("sys", "Reset to the original demo app.");
    await navigate({ method: "GET", url: "/" }, false);
  };

  // ── keyboard / focus ────────────────────────────────────────────────────
  useEffect(() => {
    if (!active) {
      const el = rootRef.current;
      if (el && el.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === "F5" || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s")) {
        e.preventDefault();
        void flush().then(() => reload());
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, flush, reload]);

  // ── splitter ────────────────────────────────────────────────────────────
  const mainRef = useRef<HTMLDivElement>(null);
  const startDrag = (e: React.PointerEvent) => {
    const main = mainRef.current;
    if (!main) return;
    e.preventDefault();
    const box = main.getBoundingClientRect();
    const tree = main.querySelector<HTMLElement>(".lv-side")?.offsetWidth ?? 0;
    const move = (ev: PointerEvent) => setRatio(Math.min(0.8, Math.max(0.2, (ev.clientX - box.left - tree) / (box.width - tree))));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.style.cursor = "";
    };
    document.body.style.cursor = "col-resize";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  // ── render ──────────────────────────────────────────────────────────────
  const ready = phase.state === "ready";
  const paths = useMemo(() => Object.keys(files), [files]);
  const isModified = useCallback((p: string) => defaultsRef.current[p] !== filesRef.current[p] && !EPHEMERAL.test(p), []);
  const currentIsText = current != null && typeof files[current] === "string";
  const show = (p: Pane) => !narrow || pane === p;
  const saveKey = isMac ? "⌘S" : "Ctrl+S";

  return (
    <div ref={rootRef} className="lv-root" data-narrow={narrow ? "" : undefined}>
      <div className="lv-toolbar" role="toolbar" aria-label="Laravel IDE">
        <button type="button" className="os-btn" disabled={!ready} onClick={() => setNewPath("app/")} title="New file">
          New file
        </button>
        <button type="button" className="os-btn" disabled={!ready || !current || !(current in files)} onClick={deleteFile} title="Delete the open file">
          Delete
        </button>
        <button type="button" className="os-btn" disabled={!ready || !current || !isModified(current) || !(current in defaultsRef.current)} onClick={revertFile} title="Undo all changes to this file">
          Revert file
        </button>
        <button type="button" className="os-btn" disabled={!ready} onClick={resetAll} title="Back to the original demo app (files and database)">
          Reset all
        </button>
        <span className="lv-spacer" />
        <label className="lv-check" title="Reload the preview after every edit">
          <input type="checkbox" checked={autoReload} onChange={(e) => setAutoReload(e.target.checked)} />
          Auto-reload
        </label>
        {!narrow && (
          <button type="button" className="os-btn" aria-pressed={consoleOpen} onClick={() => setConsoleOpen((v) => !v)} title="Show or hide the console">
            Console
          </button>
        )}
      </div>

      {narrow && (
        <div className="lv-panetabs" role="tablist">
          {(["files", "code", "preview", "console"] as Pane[]).map((p) => (
            <button key={p} type="button" role="tab" aria-selected={pane === p} className="lv-tab" onClick={() => setPane(p)}>
              {p === "files" ? "Files" : p === "code" ? "Code" : p === "preview" ? "Preview" : "Console"}
            </button>
          ))}
        </div>
      )}

      <div ref={mainRef} className="lv-main">
        <div className="lv-side os-sunken" hidden={!show("files")}>
          {newPath !== null && (
            <form
              className="lv-newfile"
              onSubmit={(e) => {
                e.preventDefault();
                void createFile(newPath);
              }}
            >
              <input
                className="os-input"
                autoFocus
                value={newPath}
                aria-label="Path of the new file"
                spellCheck={false}
                onChange={(e) => setNewPath(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && setNewPath(null)}
                onBlur={() => setTimeout(() => setNewPath(null), 150)}
              />
            </form>
          )}
          {ready ? (
            <FileTree
              paths={paths}
              current={current}
              modified={isModified}
              expanded={expanded}
              vendor={vendor}
              onToggle={(d) =>
                setExpanded((s) => {
                  const n = new Set(s);
                  if (n.has(d)) n.delete(d);
                  else n.add(d);
                  return n;
                })
              }
              onOpen={openFile}
            />
          ) : (
            <div className="lv-tree lv-muted">…</div>
          )}
        </div>

        <div className="lv-code" hidden={!show("code")} style={narrow ? undefined : { flexBasis: `${ratio * 100}%` }}>
          <div className="lv-filetabs" role="tablist" aria-label="Open files">
            {tabs.map((p) => (
              <div key={p} role="tab" aria-selected={p === current} className="lv-tab lv-filetab" title={p} onClick={() => setCurrent(p)}>
                <span>{p.split("/").pop()}</span>
                {isModified(p) && <span className="lv-dot" />}
                <button
                  type="button"
                  className="lv-x"
                  aria-label={`Close ${p}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setTabs((t) => {
                      const next = t.filter((x) => x !== p);
                      if (p === current) setCurrent(next[next.length - 1] ?? null);
                      return next;
                    });
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <div className="lv-editor-box os-sunken">
            <div ref={editorHost} className="lv-editor" hidden={!currentIsText} />
            {!currentIsText && (
              <div className="lv-placeholder">
                {!ready
                  ? ""
                  : current && current.endsWith(".sqlite")
                    ? "The SQLite database. Query it in the console: tinker, then DB::table('packages')->count()"
                    : current
                      ? "Binary file"
                      : "Open a file on the left."}
              </div>
            )}
          </div>
        </div>

        {!narrow && <div className="lv-splitter" onPointerDown={startDrag} role="separator" aria-orientation="vertical" aria-label="Resize" />}

        <div className="lv-out" hidden={!show("preview")}>
          <form
            className="lv-address"
            onSubmit={(e) => {
              e.preventDefault();
              void navigate({ method: "GET", url: address.replace(/^https?:\/\/localhost/, "") });
            }}
          >
            <button type="button" className="os-btn lv-mini" disabled={!ready || !canBack || navBusy} onClick={back} title="Back" aria-label="Back">
              ◀
            </button>
            <button type="button" className="os-btn lv-mini" disabled={!ready || navBusy} onClick={() => void reload()} title={`Reload (F5, ${saveKey})`} aria-label="Reload">
              ↻
            </button>
            <span className="lv-host">localhost</span>
            <input className="os-input lv-url" value={address} onChange={(e) => setAddress(e.target.value)} spellCheck={false} aria-label="Address" disabled={!ready} />
            <button type="submit" className="os-btn lv-mini" disabled={!ready || navBusy}>
              Go
            </button>
            {navBusy && <span className="lv-spin" aria-label="Loading" />}
          </form>
          <div className="lv-frame-box os-sunken">
            {phase.state === "loading" && (
              <div className="lv-boot">
                <p>
                  Downloading PHP {BUNDLE.php} (WebAssembly) and Laravel {BUNDLE.laravel}
                  {` · ${fmtMb(phase.loaded)}${phase.loaded <= phase.total ? ` / ${fmtMb(phase.total)}` : ""}`}
                </p>
                <span className="lv-progress" aria-hidden>
                  <span style={{ width: `${phase.total ? Math.min(100, (phase.loaded / phase.total) * 100) : 3}%` }} />
                </span>
                <p className="lv-muted">Everything runs in this tab. Nothing is sent anywhere.</p>
              </div>
            )}
            {phase.state === "booting" && (
              <div className="lv-boot">
                <p>Starting PHP and unpacking {BUNDLE.files.toLocaleString("en")} files…</p>
              </div>
            )}
            {phase.state === "error" && (
              <div className="lv-boot">
                <p className="lv-bad">Couldn't start: {phase.message}</p>
                <button type="button" className="os-btn" onClick={() => boot()}>
                  Retry
                </button>
              </div>
            )}
            {ready && doc !== null && (
              <iframe key={docKey} ref={frameRef} className="lv-frame" title="App preview" srcDoc={doc} sandbox="allow-scripts allow-forms" referrerPolicy="no-referrer" />
            )}
          </div>
        </div>
      </div>

      {(narrow ? pane === "console" : consoleOpen) && (
        <div className={`lv-bottom os-sunken${narrow ? " lv-bottom-full" : ""}`}>
          <ConsolePane
            entries={entries}
            mode={mode}
            busy={consoleBusy}
            disabled={!ready}
            onRun={(l) => void runConsole(l)}
            onClear={() => setEntries([])}
          />
        </div>
      )}

      <div className="lv-status">
        <span className="lv-status-field os-field-thin">{status}</span>
        <span className="lv-status-field lv-status-resp os-field-thin">
          {resp ? `${resp.status} ${STATUS_TEXT[resp.status] ?? ""} · ${fmtMs(resp.ms)}` : "-"}
        </span>
        <span className="lv-status-field lv-status-ver os-field-thin">
          PHP {BUNDLE.php} · Laravel {BUNDLE.laravel}
        </span>
      </div>
    </div>
  );
}
