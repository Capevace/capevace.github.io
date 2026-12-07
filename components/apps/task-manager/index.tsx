// MateffyOS Task Manager: the site's own numbers in Win2000 Task Manager
// clothes. Applications lists the open program and page windows, Processes
// lists what the page actually loaded (Resource Timing + iframes), and
// Performance graphs frame rate, main-thread busy time, heap and DOM size.
// Sampling (rAF + a 1 Hz timer) lives in ./probe and only runs while this
// window is open and the tab is visible.
import React, { useContext, useMemo, useRef, useState } from "react";
import { Pix } from "../../os/pix";
import { WMContext } from "../../os/wm";
import { appById, type AppProps } from "../registry";
import { blurApps, closeApp, focusApp, useApps } from "../store";
import { Graph, Meter } from "./Graph";
import { fmtBytes, fmtUptime, LONGTASKS, useProbe, type History, type Sample } from "./probe";
import "./task-manager.css";

const SELF = "task-manager";
const TABS = [
  { id: "apps", label: "Applications" },
  { id: "procs", label: "Processes" },
  { id: "perf", label: "Performance" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export default function TaskManager({ close }: AppProps) {
  const [tab, setTab] = useState<Tab>("perf");
  const { sample, history } = useProbe();
  const tick = useRef(0);
  const lastSample = useRef<Sample | null>(null);
  if (sample && sample !== lastSample.current) {
    lastSample.current = sample;
    tick.current++;
  }
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const procCount = sample ? sample.requests + document.getElementsByTagName("iframe").length : 0;

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + TABS.length) % TABS.length;
    setTab(TABS[n].id);
    tabRefs.current[n]?.focus();
  };

  return (
    <div className="tm-root">
      <div className="tm-menubar" aria-hidden="true">
        <span>File</span>
        <span>Options</span>
        <span>View</span>
        <span>Help</span>
      </div>
      <div role="tablist" aria-label="Task Manager" className="tm-tabs">
        {TABS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tm-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`tm-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            onKeyDown={(e) => onTabKey(e, i)}
            className="tm-tab"
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`tm-panel-${tab}`} aria-labelledby={`tm-tab-${tab}`} className="tm-panel">
        {tab === "apps" && <Applications close={close} />}
        {tab === "procs" && <Processes count={procCount} />}
        {tab === "perf" && <Performance sample={sample} history={history.current} tick={tick.current} />}
      </div>
      <div className="tm-statusbar">
        <span className="tm-status-field">Processes: {sample ? procCount : "…"}</span>
        <span className="tm-status-field" title="Estimated from long tasks and late frames, not a real CPU counter">
          CPU Usage (est.): {sample ? `${Math.round(sample.cpu)}%` : "…"}
        </span>
        <span className="tm-status-field" title={sample?.heap ? "performance.memory (Chromium only)" : "This browser does not expose the JS heap size"}>
          Mem Usage: {sample ? (sample.heap ? `${fmtBytes(sample.heap.used)} / ${fmtBytes(sample.heap.limit)}` : "n/a") : "…"}
        </span>
      </div>
    </div>
  );
}

// ── Applications ────────────────────────────────────────────────────────────

type Task = { key: string; name: string; icon: React.ComponentProps<typeof Pix>["name"]; status: string; end: () => void; switchTo: () => void };

const Applications: React.FC<{ close: () => void }> = ({ close }) => {
  const { wins, active } = useApps();
  const wm = useContext(WMContext);
  const [sel, setSel] = useState<string | null>(null);

  const tasks: Task[] = [];
  // newest program first, like the real list
  for (const w of [...wins].reverse()) {
    const def = appById(w.id);
    if (!def) continue;
    tasks.push({
      key: `app:${w.id}`,
      name: def.title,
      icon: def.icon,
      status: w.id === SELF ? "Running (that's me)" : active === w.id ? "Running" : "Running (background)",
      end: w.id === SELF ? close : () => closeApp(w.id),
      switchTo: () => focusApp(w.id),
    });
  }
  // the page's own windows (About, Projects, ...), when the desktop is up
  if (wm?.shown) {
    const def = wm.mgr.s.defs[wm.shown];
    for (const w of def?.windows ?? []) {
      const min = wm.hidden.has(w.id);
      tasks.push({
        key: `win:${w.id}`,
        name: w.title,
        icon: w.icon,
        status: min ? "Minimized" : "Running",
        // page windows can't be closed, only minimized into the taskbar
        end: () => !min && wm.mgr.minimize(w.id),
        switchTo: () => {
          blurApps();
          void wm.mgr.open(w.id);
        },
      });
    }
  }

  const cur = tasks.find((t) => t.key === sel) ?? null;
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : -1;
    if (e.key === "Enter") tasks[i].switchTo();
    else if (e.key === "Delete") tasks[i].end();
    if (n < 0 || n >= tasks.length) return;
    e.preventDefault();
    setSel(tasks[n].key);
    (e.currentTarget.parentElement?.children[n] as HTMLElement | undefined)?.focus();
  };

  return (
    <div className="tm-pane">
      <div className="tm-list os-sunken">
        <table className="tm-table">
          <thead>
            <tr>
              <th>Task</th>
              <th className="w-[150px]">Status</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((t, i) => (
              <tr
                key={t.key}
                tabIndex={sel === t.key || (!cur && i === 0) ? 0 : -1}
                aria-selected={sel === t.key}
                onClick={() => setSel(t.key)}
                onFocus={() => setSel(t.key)}
                onDoubleClick={t.switchTo}
                onKeyDown={(e) => onKey(e, i)}
              >
                <td>
                  <span className="tm-task">
                    <Pix name={t.icon} size={16} />
                    <span className="truncate">{t.name}</span>
                  </span>
                </td>
                <td>{t.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tm-buttons">
        <button type="button" className="os-btn" disabled={!cur} onClick={() => cur?.end()} title={cur?.key.startsWith("win:") ? "Page windows can only be minimized" : undefined}>
          End Task
        </button>
        <button type="button" className="os-btn" disabled={!cur} onClick={() => cur?.switchTo()}>
          Switch To
        </button>
      </div>
    </div>
  );
};

// ── Processes ───────────────────────────────────────────────────────────────

type Proc = {
  key: string;
  name: string;
  url: string;
  type: string;
  /** bytes; null = unknown (cross-origin without Timing-Allow-Origin) */
  size: number | null;
  cached: boolean;
  ms: number | null;
  /** program window that owns this iframe */
  app?: string;
};

const EXT_TYPE: [RegExp, string][] = [
  [/\.(m?js|tsx?|jsx)$/, "JS"],
  [/\.css$/, "CSS"],
  [/\.(woff2?|ttf|otf)$/, "Font"],
  [/\.(png|jpe?g|webp|avif|gif|svg|ico)$/, "Image"],
  [/\.(mp4|webm|mp3|ogg|wav)$/, "Media"],
  [/\.wasm$/, "WASM"],
  [/\.json$/, "JSON"],
];
function typeOf(r: PerformanceResourceTiming, path: string) {
  for (const [re, t] of EXT_TYPE) if (re.test(path)) return t;
  if (r.initiatorType === "css") return "CSS asset";
  return r.initiatorType || "other";
}

function readProcs(): Proc[] {
  const out: Proc[] = [];
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (nav) {
    out.push({
      key: "nav",
      name: location.pathname || "/",
      url: location.href,
      type: "Document",
      size: nav.transferSize || nav.encodedBodySize || null,
      cached: !nav.transferSize,
      ms: nav.duration,
    });
  }
  (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).forEach((r, i) => {
    let path = r.name;
    let name = r.name;
    try {
      const u = new URL(r.name);
      path = u.pathname;
      const file = u.pathname.split("/").filter(Boolean).pop() ?? u.host;
      name = u.origin === location.origin ? file : `${file} (${u.host})`;
    } catch {
      /* keep the raw name */
    }
    const opaque = !r.transferSize && !r.encodedBodySize && !r.decodedBodySize;
    out.push({
      key: `r${i}`,
      name,
      url: r.name,
      type: typeOf(r, path),
      size: opaque ? null : r.transferSize || r.encodedBodySize,
      cached: !opaque && !r.transferSize,
      ms: r.duration,
    });
  });
  document.querySelectorAll("iframe").forEach((f, i) => {
    let name = f.src || "about:blank";
    try {
      const u = new URL(f.src);
      name = `${u.host === location.host ? "" : u.host}${u.pathname}`;
    } catch {
      /* keep */
    }
    out.push({
      key: `f${i}`,
      name,
      url: f.src,
      type: "iframe",
      size: null,
      cached: false,
      ms: null,
      app: f.closest<HTMLElement>(".app-win")?.dataset.app,
    });
  });
  return out;
}

type SortKey = "name" | "type" | "size" | "ms";
const COLS: { key: SortKey; label: string; num?: boolean }[] = [
  { key: "name", label: "Image Name" },
  { key: "type", label: "Type" },
  { key: "size", label: "Size", num: true },
  { key: "ms", label: "Time", num: true },
];

const Processes: React.FC<{ count: number }> = ({ count }) => {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "size", dir: -1 });
  const [sel, setSel] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  // re-read only when something new loaded (or an iframe came or went)
  const procs = useMemo(readProcs, [count]);
  const rows = useMemo(() => {
    const k = sort.key;
    return [...procs].sort((a, b) => {
      const va = a[k] ?? -1;
      const vb = b[k] ?? -1;
      return (typeof va === "string" ? va.localeCompare(vb as string) : (va as number) - (vb as number)) * sort.dir;
    });
  }, [procs, sort]);
  const cur = rows.find((r) => r.key === sel) ?? null;
  const totals = useMemo(() => procs.reduce((n, p) => n + (p.size ?? 0), 0), [procs]);

  const end = () => {
    if (!cur) return;
    if (cur.app) {
      closeApp(cur.app);
      setNote(null);
    } else setNote(`Unable to terminate ${cur.name}: it is a critical system process (and already downloaded).`);
  };

  return (
    <div className="tm-pane">
      <div className="tm-list os-sunken">
        <table className="tm-table tm-procs">
          <thead>
            <tr>
              {COLS.map((c) => (
                <th key={c.key} className={c.num ? "tm-num" : undefined} aria-sort={sort.key === c.key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
                  <button type="button" onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key ? ((-s.dir) as 1 | -1) : c.num ? -1 : 1 }))}>
                    {c.label}
                    {sort.key === c.key && <span aria-hidden="true">{sort.dir === 1 ? " ▲" : " ▼"}</span>}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.key} aria-selected={sel === p.key} onClick={() => (setSel(p.key), setNote(null))} title={p.url}>
                <td className="tm-name">{p.name}</td>
                <td>{p.type}</td>
                <td className="tm-num" data-cached={p.cached || undefined} title={p.size == null ? "Size hidden (cross-origin)" : p.cached ? "From cache (encoded size)" : "Transferred"}>
                  {p.size == null ? "?" : fmtBytes(p.size)}
                </td>
                <td className="tm-num">{p.ms == null ? "-" : `${Math.round(p.ms)} ms`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tm-buttons">
        <span className="tm-hint truncate" role="status">
          {note ?? `${procs.length} processes, ${fmtBytes(totals)} (italic: from cache)`}
        </span>
        <button type="button" className="os-btn" disabled={!cur} onClick={end}>
          End Process
        </button>
      </div>
    </div>
  );
};

// ── Performance ─────────────────────────────────────────────────────────────

function fan(s: Sample) {
  const rpm = Math.round(900 + s.fps * 9 + s.cpu * 60);
  const mood = rpm < 1500 ? "whisper" : rpm < 2300 ? "audible hum" : rpm < 4000 ? "hairdryer" : "jet engine";
  return { rpm, mood };
}

const Performance: React.FC<{ sample: Sample | null; history: History; tick: number }> = ({ sample: s, history: h, tick }) => {
  if (!s) return <div className="tm-pane tm-wait">Measuring…</div>;
  const heapMax = s.heap ? Math.max(...h.heap) * 1.25 : 0;
  const domMax = Math.max(...h.dom) * 1.25;
  const fpsMax = Math.max(60, ...h.fps) * 1.1;
  const f = fan(s);
  return (
    <div className="tm-pane tm-perf">
      <div className="tm-perf-row">
        <fieldset className="tm-group tm-meterbox">
          <legend>CPU</legend>
          <Meter value={s.cpu} max={100} text={`${Math.round(s.cpu)} %`} label="Main thread busy, estimated" />
        </fieldset>
        <fieldset className="tm-group">
          <legend>Main thread busy history</legend>
          <Graph values={h.cpu} max={100} tick={tick} label={`Main thread busy, estimated: ${Math.round(s.cpu)} percent`} />
        </fieldset>
      </div>
      <div className="tm-perf-row">
        <fieldset className="tm-group tm-meterbox">
          <legend>FPS</legend>
          <Meter value={s.fps} max={fpsMax} text={`${Math.round(s.fps)}`} label="Frames per second" />
        </fieldset>
        <fieldset className="tm-group">
          <legend>Frame rate history</legend>
          <Graph values={h.fps} max={fpsMax} tick={tick} label={`Frame rate: ${Math.round(s.fps)} frames per second`} />
        </fieldset>
      </div>
      <div className="tm-perf-row">
        <fieldset className="tm-group">
          <legend>JS heap{s.heap ? `: ${fmtBytes(s.heap.used)}` : ""}</legend>
          {s.heap ? (
            <Graph values={h.heap} max={heapMax} tick={tick} label={`JS heap used: ${fmtBytes(s.heap.used)}`} />
          ) : (
            <div className="tm-graph tm-na">n/a in this browser</div>
          )}
        </fieldset>
        <fieldset className="tm-group">
          <legend>DOM nodes: {s.dom.toLocaleString("en")}</legend>
          <Graph values={h.dom} max={domMax} tick={tick} label={`DOM nodes: ${s.dom}`} />
        </fieldset>
      </div>
      <div className="tm-perf-stats">
        <fieldset className="tm-group">
          <legend>Network</legend>
          <dl className="tm-dl">
            <dt>Requests</dt>
            <dd>{s.requests}</dd>
            <dt>Transferred</dt>
            <dd>{fmtBytes(s.bytes)}</dd>
            <dt>Decoded</dt>
            <dd>{fmtBytes(s.decoded)}</dd>
          </dl>
        </fieldset>
        <fieldset className="tm-group">
          <legend>Frames</legend>
          <dl className="tm-dl">
            <dt>Late /s</dt>
            <dd>{s.dropped}</dd>
            <dt>Long tasks</dt>
            <dd title="Tasks over 50 ms since this window opened">{s.longTasks == null ? "n/a" : `${s.longTasks} (${Math.round(s.longTaskMs)} ms)`}</dd>
            <dt>Uptime</dt>
            <dd>{fmtUptime(s.uptime)}</dd>
          </dl>
        </fieldset>
        <fieldset className="tm-group">
          <legend>Laptop fan</legend>
          <dl className="tm-dl">
            <dt>Speed</dt>
            <dd>{f.rpm.toLocaleString("en")} rpm</dd>
            <dt>Sounds like</dt>
            <dd>{f.mood}</dd>
          </dl>
          <div className="tm-fanbar os-field-thin" aria-hidden="true">
            <span style={{ width: `${Math.min(100, (f.rpm / 5000) * 100)}%` }} />
          </div>
        </fieldset>
      </div>
      <p className="tm-foot">
        Measured live while this window is open (which is why the frame rate is never 0: counting frames needs frames).
        {!LONGTASKS && " Long tasks aren't reported by this browser."}
      </p>
    </div>
  );
};
