// The live preview: a sandboxed iframe (allow-scripts only, plus allow-forms so
// onSubmit fires; no allow-same-origin, so it has an opaque origin and can't
// reach the site, its storage or cookies). Its document is a srcdoc built from
// the preview runtime (React + harness, public/apps/jsx-ide/runtime.js,
// fetched once by this same-origin page and inlined), behind a CSP that allows
// no network at all. Compiled code goes in by postMessage; console output,
// errors and "done" come back the same way.
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { Build, Problem } from "./compile";
import { RUNTIME_HASH } from "./runtime/version";

export type ConsoleEntry = { level: string; text: string };
export type PreviewHandle = { run: (b: Build & { ok: true }, hard?: boolean) => void };
type Props = {
  onConsole: (entries: ConsoleEntry[]) => void;
  onClear: () => void;
  onError: (p: Problem) => void;
  onDone: (ms: number) => void;
};

let runtime: Promise<string> | null = null;
export function loadRuntime() {
  runtime ??= fetch(`${import.meta.env.BASE_URL}apps/jsx-ide/runtime.js?v=${RUNTIME_HASH}`)
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.text();
    })
    .catch((e) => {
      runtime = null;
      throw e;
    });
  return runtime;
}

const CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval'",
  "style-src 'unsafe-inline'",
  "img-src data: blob:",
  "media-src data: blob:",
  "font-src data:",
  "worker-src blob:",
  "connect-src 'none'",
  "form-action 'none'",
].join("; ");

const docFor = (rt: string) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
  `<meta http-equiv="Content-Security-Policy" content="${CSP}">` +
  `<meta name="viewport" content="width=device-width, initial-scale=1"><title>Preview</title>` +
  `<style>html,body{margin:0;height:100%}body{font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;background:#fff;color:#111}</style>` +
  `</head><body><div id="root"></div><script>${rt.replace(/<\/(script)/gi, "<\\/$1")}</script></body></html>`;

export const Preview = forwardRef<PreviewHandle, Props>(function Preview(props, ref) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [doc, setDoc] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [frameKey, setFrameKey] = useState(0);
  const ready = useRef(false);
  const pending = useRef<(Build & { ok: true }) | null>(null);
  const seq = useRef(0);
  const cb = useRef(props);
  cb.current = props;

  useEffect(() => {
    let live = true;
    loadRuntime().then(
      (rt) => live && setDoc(docFor(rt)),
      (e) => live && setFailed(String(e?.message ?? e)),
    );
    return () => {
      live = false;
    };
  }, []);

  const send = useCallback((b: Build & { ok: true }) => {
    const win = frameRef.current?.contentWindow;
    if (!win) return;
    win.postMessage({ jsxide: 1, type: "run", id: ++seq.current, modules: b.modules, css: b.css, entry: b.entry }, "*");
  }, []);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (!frameRef.current || e.source !== frameRef.current.contentWindow) return;
      const d = e.data;
      if (!d || d.jsxide !== 1) return;
      switch (d.type) {
        case "ready":
          ready.current = true;
          if (pending.current) {
            send(pending.current);
            pending.current = null;
          }
          break;
        case "console":
          cb.current.onConsole(d.entries);
          break;
        case "clear":
          cb.current.onClear();
          break;
        case "error":
          cb.current.onError({
            kind: "runtime",
            message: String(d.message),
            file: d.file,
            line: d.line,
            col: d.col,
            stack: d.stack,
            componentStack: d.componentStack,
          });
          break;
        case "done":
          cb.current.onDone(d.ms);
          break;
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [send]);

  useImperativeHandle(
    ref,
    () => ({
      run(b, hard) {
        if (hard || !ready.current) {
          pending.current = b;
          if (hard) {
            ready.current = false;
            setFrameKey((k) => k + 1);
          }
          return;
        }
        send(b);
      },
    }),
    [send],
  );

  if (failed)
    return (
      <div className="jx-preview-msg">
        <p>The preview runtime didn't load ({failed}).</p>
        <button type="button" className="os-btn" onClick={() => (setFailed(null), loadRuntime().then((rt) => setDoc(docFor(rt)), (e) => setFailed(String(e))))}>
          Retry
        </button>
      </div>
    );
  if (!doc) return <div className="jx-preview-msg">Starting preview…</div>;
  return (
    <iframe
      key={frameKey}
      ref={frameRef}
      className="jx-frame"
      title="Preview"
      srcDoc={doc}
      sandbox="allow-scripts allow-forms"
      referrerPolicy="no-referrer"
    />
  );
});
