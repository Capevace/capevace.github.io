// JSX IDE for MateffyOS: edit React (JSX/TSX) + CSS in CodeMirror, compiled
// in the browser by sucrase and run live in a sandboxed iframe (see
// Preview.tsx and runtime/entry.ts). Examples are canvas toys whose knobs are
// constants at the top of App.jsx. Lazy-loaded as its own chunk; nothing here
// talks to any server except fetching /apps/jsx-ide/runtime.js once.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { compile, type Build, type Problem, type SourceFile } from "./compile";
import { ConsolePane, type Line } from "./Console";
import { Editor, type EditorHandle } from "./Editor";
import { EXAMPLES, type Example } from "./examples";
import { Preview, loadRuntime, type ConsoleEntry, type PreviewHandle } from "./Preview";
import "./jsx-ide.css";

type Layout = "auto" | "split" | "stack" | "tabs";
type Saved = { example: string; edits: Record<string, Record<string, string>>; auto: boolean; layout: Layout };

const STORE = "mateffyos.jsx-ide.v1";
const readSaved = (): Partial<Saved> => {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "{}") ?? {};
  } catch {
    return {};
  }
};
const writeSaved = (s: Saved) => {
  try {
    localStorage.setItem(STORE, JSON.stringify(s));
  } catch {
    /* storage blocked: edits live for this session only */
  }
};

const MAX_LINES = 300;
const exampleById = (id: string | undefined): Example => EXAMPLES.find((e) => e.id === id) ?? EXAMPLES[0];
const filesOf = (ex: Example, edits: Saved["edits"]) => ex.files.map((f) => ({ name: f.name, code: edits[ex.id]?.[f.name] ?? f.code }));

export default function App({ active }: { active: boolean; close: () => void }) {
  const saved = useMemo(readSaved, []);
  const edits = useRef<Saved["edits"]>(saved.edits ?? {});
  const [example, setExample] = useState(() => exampleById(saved.example));
  const [reset, setReset] = useState(0);
  const filesRef = useRef<SourceFile[]>(filesOf(example, edits.current));
  const [current, setCurrent] = useState(example.entry);
  const [auto, setAuto] = useState(saved.auto ?? true);
  const [layout, setLayout] = useState<Layout>(saved.layout ?? "auto");
  const [view, setView] = useState<"code" | "preview">("preview");
  const [ratio, setRatio] = useState(0.5);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [status, setStatus] = useState("Loading…");
  const [modified, setModified] = useState<Set<string>>(() => modifiedOf(example, edits.current));
  const [size, setSize] = useState({ w: 800, h: 600 });

  const rootRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<EditorHandle>(null);
  const previewRef = useRef<PreviewHandle>(null);
  const timer = useRef<number>(0);
  const saveTimer = useRef<number>(0);
  const lineId = useRef(0);
  const compiledMs = useRef(0);
  const dismissed = useRef(false);
  const pendingJump = useRef<{ line: number; col?: number } | null>(null);

  // start fetching the preview runtime right away, in parallel with the editor
  useEffect(() => void loadRuntime().catch(() => undefined), []);

  // ── size → layout ────────────────────────────────────────────────────────
  useLayoutEffect(() => {
    const el = rootRef.current!;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);
  const eff: Exclude<Layout, "auto"> = layout !== "auto" ? layout : size.w >= 720 ? "split" : "tabs";

  // ── persistence ──────────────────────────────────────────────────────────
  const persist = useCallback(() => {
    clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => writeSaved({ example: exampleRef.current.id, edits: edits.current, auto: autoRef.current, layout: layoutRef.current }), 400);
  }, []);
  const exampleRef = useRef(example);
  exampleRef.current = example;
  const autoRef = useRef(auto);
  autoRef.current = auto;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  useEffect(persist, [example, auto, layout, persist]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // ── build + run ──────────────────────────────────────────────────────────
  const run = useCallback((hard: boolean) => {
    clearTimeout(timer.current);
    const ex = exampleRef.current;
    const b: Build = compile(filesRef.current, ex.entry);
    compiledMs.current = b.ms;
    if (b.ok === false) {
      setProblem(b.problem);
      setStatus(`✖ ${b.problem.file}:${b.problem.line ?? "?"} ${b.problem.message}`);
      return;
    }
    setProblem(null);
    dismissed.current = false;
    setLines([]);
    setStatus(`Compiling… ${b.ms.toFixed(0)} ms`);
    previewRef.current?.run(b, hard);
  }, []);

  const schedule = useCallback(
    (delay: number) => {
      if (!autoRef.current) return;
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => run(false), delay);
    },
    [run],
  );

  // a new example (or reset): fresh files, run it
  useEffect(() => {
    setModified(modifiedOf(example, edits.current));
    run(reset > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [example, reset]);

  const onChange = useCallback(
    (name: string, code: string, scrub: boolean) => {
      const ex = exampleRef.current;
      filesRef.current = filesRef.current.map((f) => (f.name === name ? { name, code } : f));
      const original = ex.files.find((f) => f.name === name)?.code;
      const per = { ...(edits.current[ex.id] ?? {}) };
      if (code === original) delete per[name];
      else per[name] = code;
      edits.current = { ...edits.current, [ex.id]: per };
      setModified((m) => {
        const has = m.has(name);
        const is = code !== original;
        if (has === is) return m;
        const n = new Set(m);
        if (is) n.add(name);
        else n.delete(name);
        return n;
      });
      persist();
      schedule(scrub ? 40 : 300);
    },
    [persist, schedule],
  );

  // ── messages from the preview ────────────────────────────────────────────
  const onConsole = useCallback((entries: ConsoleEntry[]) => {
    setLines((prev) => {
      const next = prev.slice();
      for (const e of entries) {
        const last = next[next.length - 1];
        if (last && last.level === e.level && last.text === e.text) next[next.length - 1] = { ...last, count: last.count + 1 };
        else next.push({ id: ++lineId.current, level: e.level, text: e.text, count: 1 });
      }
      return next.length > MAX_LINES ? next.slice(-MAX_LINES) : next;
    });
  }, []);
  const onError = useCallback((p: Problem) => {
    if (!dismissed.current) setProblem((cur) => cur ?? p);
    setStatus(`✖ ${p.message}`);
  }, []);
  const onDone = useCallback((ms: number) => {
    setStatus((s) => (s.startsWith("✖") ? s : `Compiled in ${compiledMs.current.toFixed(0)} ms · ran in ${ms} ms`));
  }, []);
  const onClear = useCallback(() => setLines([]), []);

  // ── jumping to an error ──────────────────────────────────────────────────
  const jump = (p: Problem) => {
    if (!p.line) return;
    if (eff === "tabs") setView("code");
    if (p.file && p.file !== current && filesRef.current.some((f) => f.name === p.file)) {
      pendingJump.current = { line: p.line, col: p.col };
      setCurrent(p.file);
    } else requestAnimationFrame(() => editorRef.current?.jumpTo(p.line!, p.col));
  };
  useEffect(() => {
    if (!pendingJump.current) return;
    const j = pendingJump.current;
    pendingJump.current = null;
    requestAnimationFrame(() => editorRef.current?.jumpTo(j.line, j.col));
  }, [current]);

  // ── splitter ─────────────────────────────────────────────────────────────
  const drag = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const main = mainRef.current!;
    const r = main.getBoundingClientRect();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    main.dataset.dragging = "";
    const move = (ev: PointerEvent) => {
      const k = eff === "split" ? (ev.clientX - r.left) / r.width : (ev.clientY - r.top) / r.height;
      setRatio(Math.min(0.8, Math.max(0.2, k)));
    };
    const up = () => {
      delete main.dataset.dragging;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const pickExample = (id: string) => {
    const ex = exampleById(id);
    clearTimeout(timer.current);
    filesRef.current = filesOf(ex, edits.current);
    setExample(ex);
    setCurrent(ex.entry);
    setProblem(null);
  };
  const doReset = () => {
    const ex = exampleRef.current;
    const { [ex.id]: _drop, ...rest } = edits.current;
    edits.current = rest;
    filesRef.current = filesOf(ex, rest);
    persist();
    setCurrent(ex.entry);
    setReset((n) => n + 1);
  };

  const docKey = `${example.id}:${reset}`;
  const errorLine = problem && problem.file === current && problem.line ? problem.line : null;
  const showCode = eff !== "tabs" || view === "code";
  const showOut = eff !== "tabs" || view === "preview";
  const basis = eff === "tabs" ? undefined : `${ratio * 100}%`;

  return (
    <div ref={rootRef} className="jx-root" data-layout={eff} data-narrow={size.w < 520 || undefined} data-active={active || undefined}>
      <div className="jx-toolbar">
        <select className="os-input jx-select" value={example.id} onChange={(e) => pickExample(e.target.value)} aria-label="Example">
          {EXAMPLES.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.title}
            </option>
          ))}
        </select>
        <button type="button" className="os-btn" onClick={() => run(true)} title="Run (Ctrl+Enter)">
          <span className="jx-play" aria-hidden="true">
            ▶
          </span>
          Run
        </button>
        <label className="jx-check" title="Re-run as you type">
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
          Auto
        </label>
        <button type="button" className="os-btn" onClick={doReset} disabled={modified.size === 0} title="Undo all edits to this example">
          Reset
        </button>
        <span className="jx-spacer" />
        <select className="os-input jx-select jx-layout" value={layout} onChange={(e) => setLayout(e.target.value as Layout)} aria-label="Layout">
          <option value="auto">Layout: auto</option>
          <option value="split">Side by side</option>
          <option value="stack">Stacked</option>
          <option value="tabs">Tabs</option>
        </select>
      </div>

      {eff === "tabs" && (
        <div className="jx-viewtabs" role="tablist">
          {(["code", "preview"] as const).map((v) => (
            <button key={v} type="button" role="tab" aria-selected={view === v} className="jx-tab" onClick={() => setView(v)}>
              {v === "code" ? "Code" : "Preview"}
              {v === "preview" && problem && <span className="jx-dot-err" aria-label="has errors" />}
            </button>
          ))}
        </div>
      )}

      <div ref={mainRef} className="jx-main">
        <section className="jx-code" hidden={!showCode} style={{ flexBasis: basis }} aria-label="Code">
          <div className="jx-filetabs" role="tablist">
            {example.files.map((f) => (
              <button
                key={f.name}
                type="button"
                role="tab"
                aria-selected={current === f.name}
                className="jx-tab"
                onClick={() => setCurrent(f.name)}
                title={modified.has(f.name) ? `${f.name} (edited)` : f.name}
              >
                {f.name}
                {modified.has(f.name) && <span className="jx-dot" aria-hidden="true" />}
              </button>
            ))}
          </div>
          <div className="jx-editor-box os-sunken">
            <Editor ref={editorRef} docKey={docKey} files={filesRef.current} current={current} errorLine={errorLine} onChange={onChange} onRun={() => run(true)} />
          </div>
        </section>

        {eff !== "tabs" && <div className="jx-splitter" onPointerDown={drag} role="separator" aria-orientation={eff === "split" ? "vertical" : "horizontal"} />}

        <section className="jx-out" hidden={!showOut} aria-label="Preview">
          <div className="jx-preview os-sunken">
            <Preview ref={previewRef} onConsole={onConsole} onClear={onClear} onError={onError} onDone={onDone} />
            {problem && (
              <div className="jx-overlay" role="alert">
                <div className="jx-overlay-head">
                  <b>{problem.kind === "compile" ? "Compile error" : "Runtime error"}</b>
                  {problem.file && (
                    <button type="button" className="jx-loc" onClick={() => jump(problem)}>
                      {problem.file}
                      {problem.line ? `:${problem.line}${problem.col ? `:${problem.col}` : ""}` : ""}
                    </button>
                  )}
                  <button type="button" className="jx-overlay-x" onClick={() => ((dismissed.current = true), setProblem(null))} aria-label="Dismiss">
                    ×
                  </button>
                </div>
                <pre className="jx-overlay-msg">{problem.message}</pre>
                {problem.kind === "compile" && problem.line && <CodeFrame code={filesRef.current.find((f) => f.name === problem.file)?.code ?? ""} line={problem.line} col={problem.col} />}
                {problem.componentStack && <pre className="jx-overlay-stack">{problem.componentStack}</pre>}
                {!problem.componentStack && problem.stack && <pre className="jx-overlay-stack">{problem.stack}</pre>}
                <p className="jx-overlay-hint">{problem.kind === "compile" ? "The preview shows the last version that compiled." : "Fix the code and it re-runs."}</p>
              </div>
            )}
          </div>
          <ConsolePane lines={lines} open={consoleOpen} onToggle={() => setConsoleOpen(!consoleOpen)} onClear={() => setLines([])} />
        </section>
      </div>

      <div className="jx-status">
        <span className="jx-status-main os-field-thin" data-error={status.startsWith("✖") || undefined}>
          {status}
        </span>
        <span className="jx-status-hint os-field-thin">Alt+drag a number · Ctrl+Enter runs</span>
      </div>
    </div>
  );
}

function modifiedOf(ex: Example, edits: Saved["edits"]) {
  return new Set(Object.keys(edits[ex.id] ?? {}).filter((n) => ex.files.some((f) => f.name === n && f.code !== edits[ex.id][n])));
}

/** A few lines around a compile error, with a caret under the column */
function CodeFrame({ code, line, col }: { code: string; line: number; col?: number }) {
  const all = code.split("\n");
  const from = Math.max(1, line - 2);
  const to = Math.min(all.length, line + 1);
  const width = String(to).length;
  const out: string[] = [];
  for (let n = from; n <= to; n++) {
    out.push(`${n === line ? ">" : " "} ${String(n).padStart(width)} | ${all[n - 1]}`);
    if (n === line && col) out.push(`  ${" ".repeat(width)} | ${" ".repeat(Math.max(0, col - 1))}^`);
  }
  return <pre className="jx-frame-code">{out.join("\n")}</pre>;
}
