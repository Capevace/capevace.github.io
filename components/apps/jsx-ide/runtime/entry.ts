// The preview runtime of the JSX IDE: React + ReactDOM and a small harness,
// bundled once into public/apps/jsx-ide/runtime.js (see build-runtime.mjs)
// and inlined by the IDE into the srcdoc of a sandboxed iframe
// (sandbox="allow-scripts allow-forms", opaque origin, CSP with no network).
//
// The parent posts { type: "run", modules, css, entry } (code already
// compiled to CommonJS by sucrase, loops guarded); the harness tears down the
// previous run (React root, timers, frames and window/document listeners the
// user code left behind, injected DOM) and evaluates the new one. Console
// output, errors and runaway loops are reported back with postMessage.
/* eslint-disable @typescript-eslint/no-explicit-any */
import type * as ReactNS from "react";
import type * as ReactDOMClientNS from "react-dom/client";

declare const require: (id: string) => any;

const React: typeof ReactNS = require("react");
const ReactDOM = require("react-dom");
const ReactDOMClient: typeof ReactDOMClientNS = require("react-dom/client");
const JsxRuntime = require("react/jsx-runtime");

const BUILTIN: Record<string, unknown> = {
  react: React,
  "react-dom": ReactDOM,
  "react-dom/client": ReactDOMClient,
  "react/jsx-runtime": JsxRuntime,
  "react/jsx-dev-runtime": { Fragment: JsxRuntime.Fragment, jsxDEV: JsxRuntime.jsx },
};

type Module = { name: string; code: string };
type RunMsg = { type: "run"; id: number; modules: Module[]; css: Module[]; entry: string };

const parentWin = window.parent;
const post = (m: Record<string, unknown>) => parentWin.postMessage({ jsxide: 1, ...m }, "*");

// ── Originals, before user code can touch anything ─────────────────────────
const oRaf = window.requestAnimationFrame.bind(window);
const oCaf = window.cancelAnimationFrame.bind(window);
const oSetTimeout = window.setTimeout.bind(window);
const oClearTimeout = window.clearTimeout.bind(window);
const oSetInterval = window.setInterval.bind(window);
const oClearInterval = window.clearInterval.bind(window);
const oConsole = { ...console };
const now = () => performance.now();

// ── Console forwarding (batched: an animation loop may log every frame) ────
type Entry = { level: string; text: string };
let queue: Entry[] = [];
let flushing = false;
const flush = () => {
  flushing = false;
  if (!queue.length) return;
  post({ type: "console", entries: queue });
  queue = [];
};
const emit = (level: string, text: string) => {
  if (queue.length < 400) queue.push({ level, text });
  if (!flushing) {
    flushing = true;
    oSetTimeout(flush, 60);
  }
};

function inspect(v: unknown, depth = 0, seen = new Set<unknown>()): string {
  if (typeof v === "string") return depth ? JSON.stringify(v) : v;
  if (typeof v === "function") return `ƒ ${v.name || "anonymous"}()`;
  if (typeof v === "symbol" || typeof v === "bigint") return String(v) + (typeof v === "bigint" ? "n" : "");
  if (v === null || typeof v !== "object") return String(v);
  if (v instanceof Error) return `${v.name}: ${v.message}`;
  if (seen.has(v)) return "[Circular]";
  if (depth > 2) return Array.isArray(v) ? "[…]" : "{…}";
  if (typeof Node !== "undefined" && v instanceof Node) return `<${(v as Element).tagName?.toLowerCase() ?? v.nodeName}>`;
  seen.add(v);
  if (Array.isArray(v) || ArrayBuffer.isView(v)) {
    const arr = Array.from(v as ArrayLike<unknown>);
    const items = arr.slice(0, 30).map((x) => inspect(x, depth + 1, seen));
    if (arr.length > 30) items.push(`… ${arr.length - 30} more`);
    return `[${items.join(", ")}]`;
  }
  if (v instanceof Map) return `Map(${v.size}) {${[...v].slice(0, 20).map(([k, x]) => `${inspect(k, depth + 1, seen)} => ${inspect(x, depth + 1, seen)}`).join(", ")}}`;
  if (v instanceof Set) return `Set(${v.size}) {${[...v].slice(0, 20).map((x) => inspect(x, depth + 1, seen)).join(", ")}}`;
  const keys = Object.keys(v);
  const body = keys.slice(0, 20).map((k) => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${inspect((v as any)[k], depth + 1, seen)}`);
  if (keys.length > 20) body.push("…");
  const name = (v as object).constructor?.name;
  return `${name && name !== "Object" ? name + " " : ""}{${body.join(", ")}}`;
}
const fmt = (args: unknown[]) => args.map((a) => inspect(a)).join(" ");

for (const level of ["log", "info", "warn", "error", "debug"] as const) {
  (console as any)[level] = (...args: unknown[]) => {
    emit(level, fmt(args));
    (oConsole as any)[level](...args);
  };
}
console.clear = () => post({ type: "clear" });
window.alert = (msg?: unknown) => emit("info", `alert: ${inspect(msg)}`);

// ── Errors ─────────────────────────────────────────────────────────────────
let moduleNames: string[] = [];
const LOC_RE = /([\w.-]+\.(?:jsx|tsx|js|ts)):(\d+):(\d+)/;
function locate(err: unknown, file?: string, line?: number, col?: number) {
  const stack = err instanceof Error ? String(err.stack ?? "") : "";
  for (const l of stack.split("\n")) {
    const m = LOC_RE.exec(l);
    if (m && moduleNames.includes(m[1])) return { file: m[1], line: +m[2], col: +m[3] };
  }
  if (file && moduleNames.includes(file)) return { file, line, col };
  return {};
}
function cleanStack(err: unknown) {
  if (!(err instanceof Error) || !err.stack) return "";
  return err.stack
    .split("\n")
    .filter((l) => LOC_RE.test(l) && moduleNames.some((n) => l.includes(n)))
    .slice(0, 6)
    .map((l) => l.trim())
    .join("\n");
}
function report(err: unknown, extra: { file?: string; line?: number; col?: number; componentStack?: string } = {}) {
  const message = err instanceof Error ? `${err.name}: ${err.message}` : `Uncaught ${inspect(err)}`;
  const at = locate(err, extra.file, extra.line, extra.col);
  post({ type: "error", message, ...at, stack: cleanStack(err), componentStack: extra.componentStack?.trim().split("\n").slice(0, 6).join("\n") });
  emit("error", message);
}
window.addEventListener("error", (e) => {
  report(e.error ?? e.message, { file: e.filename?.split("/").pop(), line: e.lineno, col: e.colno });
  e.preventDefault();
});
window.addEventListener("unhandledrejection", (e) => {
  report(e.reason);
  e.preventDefault();
});

// ── Loop guard: the IDE inserts __lg$(line) into every loop. If one chunk of
// synchronous work (between two microtask checkpoints) spins for over 2 s, the
// loop throws instead of freezing the whole tab. ────────────────────────────
const LOOP_LIMIT = 2000;
let lgStart = 0;
let lgCount = 0;
let lgTripped = false;
const lgReset = () => {
  lgStart = 0;
};
function loopGuard(file: string, line: number) {
  if (lgTripped) throw new Error(`Stopped: a loop in ${file} line ${line} ran for over ${LOOP_LIMIT / 1000} s`);
  if (lgStart === 0) {
    lgStart = now();
    queueMicrotask(lgReset);
  } else if ((++lgCount & 1023) === 0 && now() - lgStart > LOOP_LIMIT) {
    lgTripped = true;
    post({ type: "error", message: `Infinite loop? The loop at ${file}:${line} ran for over ${LOOP_LIMIT / 1000} s and was stopped.`, file, line, col: 1 });
    throw new Error(`Stopped: a loop in ${file} line ${line} ran for over ${LOOP_LIMIT / 1000} s`);
  }
  return true;
}

// ── Tracking what user code leaves running, so a re-run starts clean ───────
const rafs = new Set<number>();
const timeouts = new Set<number>();
const intervals = new Set<number>();
let listeners: [EventTarget, string, EventListenerOrEventListenerObject, unknown][] = [];
let tracking = true;

window.requestAnimationFrame = (cb) => {
  const id = oRaf((t) => {
    rafs.delete(id);
    cb(t);
  });
  rafs.add(id);
  return id;
};
window.cancelAnimationFrame = (id) => {
  rafs.delete(id);
  oCaf(id);
};
(window as any).setTimeout = (cb: any, ms?: number, ...args: unknown[]) => {
  const id = oSetTimeout(
    (...a: unknown[]) => {
      timeouts.delete(id);
      if (typeof cb === "function") cb(...a);
    },
    ms,
    ...args,
  );
  timeouts.add(id);
  return id;
};
window.clearTimeout = (id) => {
  if (id !== undefined) timeouts.delete(id as number);
  oClearTimeout(id);
};
(window as any).setInterval = (cb: any, ms?: number, ...args: unknown[]) => {
  const id = oSetInterval(cb, ms, ...args);
  intervals.add(id);
  return id;
};
window.clearInterval = (id) => {
  if (id !== undefined) intervals.delete(id as number);
  oClearInterval(id);
};
for (const target of [window, document] as EventTarget[]) {
  const add = target.addEventListener.bind(target);
  const remove = target.removeEventListener.bind(target);
  target.addEventListener = (type: string, fn: any, opts?: any) => {
    if (tracking && fn) listeners.push([target, type, fn, opts]);
    add(type, fn, opts);
  };
  target.removeEventListener = (type: string, fn: any, opts?: any) => {
    listeners = listeners.filter((l) => !(l[0] === target && l[1] === type && l[2] === fn));
    remove(type, fn, opts);
  };
}

// ── Modules ────────────────────────────────────────────────────────────────
type Def = (require: (id: string) => unknown, module: { exports: any }, exports: any, lg: (line: number) => boolean) => void;
const defs = new Map<string, Def>();
const cache = new Map<string, { exports: any }>();
(window as any).__jsxide_define = (name: string, fn: Def) => defs.set(name, fn);

function resolve(from: string, id: string): string | null {
  if (!id.startsWith(".")) return null;
  const base = from.split("/").slice(0, -1);
  for (const part of id.split("/")) {
    if (part === "..") base.pop();
    else if (part !== ".") base.push(part);
  }
  const path = base.join("/");
  for (const cand of [path, `${path}.jsx`, `${path}.tsx`, `${path}.js`, `${path}.ts`, `${path}/index.jsx`, `${path}/index.js`]) {
    if (defs.has(cand) || cssNames.has(cand)) return cand;
  }
  return path;
}
let cssNames = new Set<string>();

function requireFrom(from: string) {
  return (id: string): unknown => {
    if (id in BUILTIN) return BUILTIN[id];
    const name = resolve(from, id);
    if (name === null)
      throw new Error(`Cannot find module "${id}". The preview has no network: only react, react-dom and your own files (./name) can be imported.`);
    if (cssNames.has(name) || name.endsWith(".css")) {
      if (!cssNames.has(name)) throw new Error(`Cannot find "${id}" (imported from ${from})`);
      return {};
    }
    const hit = cache.get(name);
    if (hit) return hit.exports;
    const def = defs.get(name);
    if (!def) throw new Error(`Cannot find module "${id}" (imported from ${from})`);
    const mod = { exports: {} as any };
    cache.set(name, mod);
    def(requireFrom(name), mod, mod.exports, (line) => loopGuard(name, line));
    return mod.exports;
  };
}

// ── Running ────────────────────────────────────────────────────────────────
let root: ReactDOMClientNS.Root | null = null;
const initialHead = new Set(Array.from(document.head.childNodes));
const harnessScripts = new Set(Array.from(document.body.querySelectorAll("script")));

function teardown() {
  if (root) {
    const r = root;
    root = null;
    try {
      r.unmount();
    } catch (e) {
      oConsole.error(e);
    }
  }
  rafs.forEach(oCaf);
  rafs.clear();
  timeouts.forEach(oClearTimeout);
  timeouts.clear();
  intervals.forEach(oClearInterval);
  intervals.clear();
  for (const [t, type, fn, opts] of listeners) EventTarget.prototype.removeEventListener.call(t, type, fn, opts as any);
  listeners = [];
  // Back to an empty page: <div id="root"> and the runtime script
  for (const n of Array.from(document.head.childNodes)) if (!initialHead.has(n)) n.remove();
  for (const n of Array.from(document.body.childNodes)) if (!harnessScripts.has(n as HTMLScriptElement)) n.remove();
  document.body.removeAttribute("style");
  document.body.removeAttribute("class");
  document.documentElement.removeAttribute("style");
  document.documentElement.removeAttribute("class");
  document.title = "Preview";
  defs.clear();
  cache.clear();
  lgTripped = false;
  lgStart = 0;
}

function run(msg: RunMsg) {
  const t0 = now();
  teardown();
  moduleNames = msg.modules.map((m) => m.name);
  cssNames = new Set(msg.css.map((c) => c.name));
  const rootEl = document.createElement("div");
  rootEl.id = "root";
  document.body.insertBefore(rootEl, document.body.firstChild);
  for (const c of msg.css) {
    const style = document.createElement("style");
    style.dataset.file = c.name;
    style.textContent = c.code;
    document.head.appendChild(style);
  }
  // One inline <script> per module, named with sourceURL so stack traces say
  // "App.jsx:12:5". Line numbers match the editor (sucrase keeps lines and
  // the wrapper sits on line 1).
  for (const m of msg.modules) {
    const s = document.createElement("script");
    s.textContent = `__jsxide_define(${JSON.stringify(m.name)}, function (require, module, exports, __lg$) {${m.code}\n});\n//# sourceURL=${m.name}`;
    document.head.appendChild(s);
    s.remove();
  }
  try {
    const exp = requireFrom("")("./" + msg.entry) as any;
    const C = exp && (exp.default ?? exp.App ?? (typeof exp === "function" ? exp : null));
    if (typeof C === "function" || (C && typeof C === "object" && "$$typeof" in C)) {
      tracking = false;
      root = ReactDOMClient.createRoot(rootEl, {
        onUncaughtError: (error, info) => report(error, { componentStack: info.componentStack }),
        onCaughtError: (error) => emit("error", `Caught by an error boundary: ${inspect(error)}`),
      });
      tracking = true;
      ReactDOM.flushSync(() => root!.render(React.createElement(C)));
    }
  } catch (e) {
    tracking = true;
    report(e);
  }
  post({ type: "done", id: msg.id, ms: Math.round(now() - t0) });
}

window.addEventListener("message", (e) => {
  if (e.source !== parentWin) return;
  const d = e.data;
  if (d && d.jsxide === 1 && d.type === "run") run(d as RunMsg);
});
listeners = []; // the harness's own listeners above stay for good
post({ type: "ready" });
