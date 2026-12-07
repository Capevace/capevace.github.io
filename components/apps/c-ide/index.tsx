// C IDE for MateffyOS: edit C in CodeMirror, compile it to WebAssembly with
// xcc (tyfkda/xcc, MIT) and run it, all in the browser. The compiler bundle
// (~160 KB gzipped) is self-hosted under /apps/c-ide/ and only fetched when
// this window opens. Compiling and running happen in a Web Worker
// (./worker.ts) that the Stop button can terminate.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { EditorView } from "@codemirror/view";
import { createEditor, goToLine, replaceDoc, setDiagnostics, type Diagnostic } from "./editor";
import { EXAMPLES, exampleById } from "./examples";
import type { FromWorker, ToWorker } from "./protocol";
import { loadToolchain, type Toolchain } from "./sysroot";
import "./c-ide.css";

const SRC_KEY = "mateffyos.c-ide.src";
const EX_KEY = "mateffyos.c-ide.example";
const MAX_CONSOLE = 200_000;

const store = {
  get(k: string) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string) {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* storage blocked: this session only */
    }
  },
};

type Kind = "out" | "err" | "sys" | "ok" | "bad" | "in" | "diag" | "ctx";
type Seg = { kind: Kind; text: string; line?: number; col?: number };
type Phase = "idle" | "compiling" | "running" | "input";
type Tc = { state: "loading"; loaded: number; total: number } | { state: "ready"; tc: Toolchain } | { state: "error"; message: string };

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** "a b 'c d'" -> ["a", "b", "c d"] */
function splitArgs(s: string) {
  const out: string[] = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  for (let m; (m = re.exec(s)); ) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

/** xcc reports "/src/main.c(12): message", then the source line and a caret */
function parseDiagnostics(log: string): { segs: Seg[]; diags: Diagnostic[] } {
  const segs: Seg[] = [];
  const diags: Diagnostic[] = [];
  if (!log.trim()) return { segs, diags };
  for (const raw of log.replace(/\n$/, "").split("\n")) {
    const m = /^\/src\/main\.c\((\d+)\):\s*(.*)$/.exec(raw);
    if (m) {
      const line = Number(m[1]);
      diags.push({ line, message: m[2] });
      segs.push({ kind: "diag", text: `main.c:${line}: ${m[2]}`, line });
      segs.push({ kind: "ctx", text: "\n" });
    } else {
      segs.push({ kind: "ctx", text: raw.replace(/\/src\/main\.c/g, "main.c").replace(/\/usr\/lib\/mateffyos_rt\.c/g, "runtime") + "\n" });
    }
  }
  return { segs, diags };
}

const fmtMs = (ms: number) => (ms < 10 ? `${ms.toFixed(1)} ms` : ms < 2000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);
const fmtKb = (n: number) => `${n < 10240 ? (n / 1024).toFixed(1) : Math.round(n / 1024)} KB`;

export default function App({ active }: { active: boolean; close: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const editorHost = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const consoleRef = useRef<HTMLPreElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const runRef = useRef<() => void>(() => {});

  const [tc, setTc] = useState<Tc>({ state: "loading", loaded: 0, total: 0 });
  const [phase, setPhase] = useState<Phase>("idle");
  const [exId, setExId] = useState(() => {
    const id = store.get(EX_KEY);
    return id && exampleById(id) ? id : "hello";
  });
  const [args, setArgs] = useState("");
  const [status, setStatus] = useState("Ready");
  const [line, setLine] = useState("");

  // ── console ────────────────────────────────────────────────────────────
  const segsRef = useRef<Seg[]>([]);
  const [, setTick] = useState(0);
  const frame = useRef(0);
  const stick = useRef(true);
  const repaint = useCallback(() => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      setTick((n) => n + 1);
    });
  }, []);
  const print = useCallback(
    (seg: Seg) => {
      const segs = segsRef.current;
      const last = segs[segs.length - 1];
      if (last && last.kind === seg.kind && seg.line === undefined && last.line === undefined) last.text += seg.text;
      else segs.push({ ...seg });
      let total = 0;
      for (const s of segs) total += s.text.length;
      // keep the last MAX_CONSOLE characters, cut at a line start
      while (total > MAX_CONSOLE && segs.length) {
        const first = segs[0];
        const excess = total - MAX_CONSOLE;
        if (first.text.length <= excess || first.line !== undefined) {
          total -= first.text.length;
          segs.shift();
        } else {
          const nl = first.text.indexOf("\n", excess);
          const cut = nl < 0 ? first.text.length : nl + 1;
          first.text = first.text.slice(cut);
          total -= cut;
          if (!first.text) segs.shift();
        }
      }
      repaint();
    },
    [repaint],
  );
  const clearConsole = useCallback(() => {
    segsRef.current = [];
    repaint();
  }, [repaint]);
  /** program output: understands "\x1b[2J" / "\x1b[H" (clear) and "\r" */
  const programText = useCallback(
    (kind: Kind, text: string) => {
      const parts = text.split(/(\x1b\[[0-9;?]*[A-Za-z]|\r\n?)/);
      for (const p of parts) {
        if (!p) continue;
        if (p[0] === "\x1b") {
          const cmd = p[p.length - 1];
          if ((cmd === "J" && p.includes("2")) || (cmd === "H" && (p === "\x1b[H" || p === "\x1b[1;1H"))) clearConsole();
          continue;
        }
        if (p === "\r\n") {
          print({ kind, text: "\n" });
          continue;
        }
        if (p === "\r") {
          // carriage return: drop the current line so it can be redrawn
          const segs = segsRef.current;
          for (let i = segs.length - 1; i >= 0; i--) {
            const nl = segs[i].text.lastIndexOf("\n");
            if (nl >= 0) {
              segs[i].text = segs[i].text.slice(0, nl + 1);
              segs.length = i + 1;
              break;
            }
            if (i === 0) segs.length = 0;
          }
          repaint();
          continue;
        }
        print({ kind, text: p });
      }
    },
    [clearConsole, print, repaint],
  );

  // Keep the console scrolled to the end unless the reader scrolled up
  useLayoutEffect(() => {
    const el = consoleRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  });
  const onConsoleScroll = () => {
    const el = consoleRef.current;
    if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
  };

  // ── toolchain ──────────────────────────────────────────────────────────
  useEffect(() => {
    let alive = true;
    loadToolchain((loaded, total) => alive && setTc({ state: "loading", loaded, total }))
      .then((t) => alive && setTc({ state: "ready", tc: t }))
      .catch((e) => alive && setTc({ state: "error", message: e instanceof Error ? e.message : String(e) }));
    return () => {
      alive = false;
    };
  }, []);

  // ── editor ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const saved = store.get(SRC_KEY);
    let timer = 0;
    const view = createEditor(editorHost.current!, saved ?? exampleById(exId)!.source, {
      onRun: () => runRef.current(),
      onChange: (doc) => {
        clearTimeout(timer);
        timer = window.setTimeout(() => store.set(SRC_KEY, doc), 400);
      },
    });
    viewRef.current = view;
    return () => {
      clearTimeout(timer);
      store.set(SRC_KEY, view.state.doc.toString());
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── worker ─────────────────────────────────────────────────────────────
  const t0 = useRef(0);
  const compileMs = useRef(0);
  const decoders = useRef<Record<number, TextDecoder>>({});

  const kill = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);
  useEffect(() => kill, [kill]);

  const onMessage = useCallback(
    (msg: FromWorker) => {
      switch (msg.type) {
        case "compiled": {
          compileMs.current = msg.ms;
          const { segs, diags } = parseDiagnostics(msg.log);
          viewRef.current?.dispatch({ effects: setDiagnostics.of(diags) });
          if (!msg.ok) {
            const n = diags.length;
            print({ kind: "bad", text: `Compilation failed${n ? ` (${n} error${n === 1 ? "" : "s"})` : ""}:\n` });
            for (const s of segs) print(s);
            setPhase("idle");
            setStatus(`Compile failed · ${fmtMs(msg.ms)}`);
            if (diags[0] && viewRef.current) goToLine(viewRef.current, diags[0].line);
            return;
          }
          for (const s of segs) print(s);
          print({ kind: "sys", text: `Compiled in ${fmtMs(msg.ms)} (${fmtKb(msg.size ?? 0)} wasm). Running...\n` });
          t0.current = performance.now();
          setPhase("running");
          setStatus(`Compiled in ${fmtMs(msg.ms)} · running...`);
          return;
        }
        case "output": {
          for (const { fd, bytes } of msg.chunks) {
            const d = (decoders.current[fd] ??= new TextDecoder());
            programText(fd === 2 ? "err" : "out", d.decode(bytes, { stream: true }));
          }
          return;
        }
        case "input":
          setPhase("input");
          setStatus("Waiting for input · Enter sends a line, Ctrl+D ends input");
          requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
          return;
        case "exit": {
          const ms = performance.now() - t0.current;
          const segs = segsRef.current;
          const tail = segs[segs.length - 1]?.text ?? "";
          if (tail && !tail.endsWith("\n")) print({ kind: "sys", text: "\n" });
          if (msg.error) {
            print({ kind: "bad", text: `${msg.error}\n` });
            setStatus(`Crashed · compile ${fmtMs(compileMs.current)}`);
          } else {
            print({ kind: msg.code === 0 ? "ok" : "bad", text: `Program exited with code ${msg.code}.\n` });
            setStatus(`Exit code ${msg.code} · compile ${fmtMs(compileMs.current)} · run ${fmtMs(ms)}`);
          }
          setPhase("idle");
          return;
        }
      }
    },
    [print, programText],
  );

  const worker = useCallback(() => {
    if (workerRef.current) return workerRef.current;
    if (tc.state !== "ready") return null;
    const w = new Worker(new URL("./worker.ts", import.meta.url), { type: "module", name: "c-ide" });
    w.onmessage = (e: MessageEvent<FromWorker>) => onMessage(e.data);
    w.onerror = (e) => {
      print({ kind: "bad", text: `Worker error: ${e.message || "failed to start"}\n` });
      setPhase("idle");
      kill();
    };
    const init: ToWorker = { type: "init", cc: tc.tc.cc, files: tc.tc.files };
    w.postMessage(init);
    workerRef.current = w;
    return w;
  }, [tc, onMessage, print, kill]);

  const busy = phase !== "idle";

  const run = useCallback(() => {
    const view = viewRef.current;
    if (!view || tc.state !== "ready") return;
    // Run while running: restart
    if (busy) kill();
    const w = worker();
    if (!w) return;
    decoders.current = {};
    clearConsole();
    stick.current = true;
    setLine("");
    setPhase("compiling");
    setStatus("Compiling...");
    const msg: ToWorker = { type: "run", source: view.state.doc.toString(), args: splitArgs(args) };
    w.postMessage(msg);
  }, [tc, busy, kill, worker, clearConsole, args]);
  runRef.current = run;

  const stop = useCallback(() => {
    if (!busy) return;
    kill();
    const segs = segsRef.current;
    const tail = segs[segs.length - 1]?.text ?? "";
    if (tail && !tail.endsWith("\n")) print({ kind: "sys", text: "\n" });
    print({ kind: "bad", text: "Stopped.\n" });
    setPhase("idle");
    setStatus("Stopped");
  }, [busy, kill, print]);

  const sendLine = (eof: boolean) => {
    const w = workerRef.current;
    if (!w || phase !== "input") return;
    if (eof) {
      if (line) {
        print({ kind: "in", text: line });
        w.postMessage({ type: "stdin", text: line } satisfies ToWorker);
      }
      print({ kind: "sys", text: "^D\n" });
      w.postMessage({ type: "stdin", text: null } satisfies ToWorker);
    } else {
      print({ kind: "in", text: line + "\n" });
      w.postMessage({ type: "stdin", text: line + "\n" } satisfies ToWorker);
    }
    setLine("");
    setPhase("running");
    setStatus("Running...");
  };

  const loadExample = (id: string) => {
    const ex = exampleById(id);
    const view = viewRef.current;
    if (!ex || !view) return;
    setExId(id);
    store.set(EX_KEY, id);
    replaceDoc(view, ex.source);
    store.set(SRC_KEY, ex.source);
    view.focus();
  };

  // ── keyboard / focus ───────────────────────────────────────────────────
  useEffect(() => {
    if (!active) {
      const el = rootRef.current;
      if (el && el.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      // the editor's own keymap already ran it
      if (e.defaultPrevented) return;
      if ((e.key === "Enter" && (e.metaKey || e.ctrlKey)) || e.key === "F5") {
        e.preventDefault();
        runRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const el = rootRef.current;
    if (el && !el.contains(document.activeElement)) viewRef.current?.focus();
  }, [active]);

  // ── render ─────────────────────────────────────────────────────────────
  const ready = tc.state === "ready";
  const runLabel = isMac ? "⌘+Enter" : "Ctrl+Enter";

  return (
    <div ref={rootRef} className="cide-root">
      <div className="cide-toolbar" role="toolbar" aria-label="C IDE">
        <label className="cide-ex">
          <span className="cide-sr">Example</span>
          <select className="os-input cide-select" value={exId} onChange={(e) => loadExample(e.target.value)} title="Load an example program">
            {EXAMPLES.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="os-btn cide-run" onClick={run} disabled={!ready} title={`Compile & Run (${runLabel})`}>
          <span className="cide-ico cide-ico-run" aria-hidden />
          <span className="cide-wide">Compile &amp; Run</span>
          <span className="cide-narrow">Run</span>
        </button>
        <button type="button" className="os-btn" onClick={stop} disabled={!busy} title="Stop the program">
          <span className="cide-ico cide-ico-stop" aria-hidden />
          Stop
        </button>
        <button type="button" className="os-btn" onClick={() => loadExample(exId)} title="Restore the example's original code">
          Reset
        </button>
        <label className="cide-args">
          <span>Args:</span>
          <input className="os-input" value={args} onChange={(e) => setArgs(e.target.value)} placeholder="argv[1] ..." spellCheck={false} />
        </label>
      </div>

      <div className="cide-split">
        <div className="cide-editor os-sunken">
          <div ref={editorHost} className="cide-editor-host" />
        </div>
        <div className="cide-out os-sunken">
          <pre
            ref={consoleRef}
            className="cide-console os-scroll"
            onScroll={onConsoleScroll}
            onClick={() => phase === "input" && inputRef.current?.focus({ preventScroll: true })}
            aria-live="polite"
            aria-label="Program output"
          >
            {tc.state === "loading" && (
              <span className="cide-loading">
                Loading C compiler (xcc){tc.total ? ` ${fmtKb(tc.loaded)} / ${fmtKb(tc.total)}` : ""}...
                <span className="cide-progress" aria-hidden>
                  <span style={{ width: `${tc.total ? Math.min(100, (tc.loaded / tc.total) * 100) : 4}%` }} />
                </span>
              </span>
            )}
            {tc.state === "error" && <span className="cide-c-bad">Couldn't load the compiler: {tc.message}{"\n"}</span>}
            {ready && segsRef.current.length === 0 && phase === "idle" && (
              <span className="cide-c-sys">
                xcc C compiler ready. Press Compile &amp; Run ({runLabel}).{"\n"}
              </span>
            )}
            {segsRef.current.map((s, i) =>
              s.kind === "diag" ? (
                <button key={i} type="button" className="cide-diag" onClick={() => viewRef.current && goToLine(viewRef.current, s.line!)}>
                  {s.text}
                </button>
              ) : (
                <span key={i} className={`cide-c-${s.kind}`}>
                  {s.text}
                </span>
              ),
            )}
            {phase === "input" && (
              <input
                ref={inputRef}
                className="cide-stdin"
                value={line}
                aria-label="Program input"
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                onChange={(e) => setLine(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.metaKey && !e.ctrlKey) {
                    e.preventDefault();
                    sendLine(false);
                  } else if (e.key === "d" && e.ctrlKey) {
                    e.preventDefault();
                    sendLine(true);
                  }
                }}
              />
            )}
            {(phase === "compiling" || phase === "running") && <span className="cide-cursor" aria-hidden />}
          </pre>
          {phase === "input" && (
            <button type="button" className="os-btn cide-eof" onClick={() => sendLine(true)} title="End of input (Ctrl+D)">
              EOF
            </button>
          )}
        </div>
      </div>

      <div className="cide-status">
        <span className="cide-status-field os-field-thin">{status}</span>
        <span className="cide-status-field cide-status-phase os-field-thin">
          {tc.state === "loading" ? "Loading" : phase === "idle" ? "Idle" : phase === "compiling" ? "Compiling" : phase === "input" ? "Input" : "Running"}
        </span>
      </div>
    </div>
  );
}
