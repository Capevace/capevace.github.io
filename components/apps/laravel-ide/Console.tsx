// The console pane: `php artisan …` commands, or tinker-style PHP snippets
// (each runs in a fresh request with the app booted; variables don't carry
// over between lines).
import React, { useLayoutEffect, useRef, useState } from "react";
import { parseAnsi } from "./ansi";

export type Entry = { id: number; kind: "cmd" | "out" | "sys"; text: string };
export type Mode = "artisan" | "tinker";

type Props = {
  entries: Entry[];
  mode: Mode;
  busy: boolean;
  disabled: boolean;
  onRun: (line: string) => void;
  onClear: () => void;
};

const MAX_HISTORY = 50;

export function ConsolePane({ entries, mode, busy, disabled, onRun, onClear }: Props) {
  const outRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const stick = useRef(true);
  const [line, setLine] = useState("");
  const hist = useRef<string[]>([]);
  const pos = useRef(-1);

  useLayoutEffect(() => {
    const el = outRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [entries, busy]);

  const submit = () => {
    const l = line.trim();
    if (!l || busy || disabled) return;
    hist.current = [l, ...hist.current.filter((h) => h !== l)].slice(0, MAX_HISTORY);
    pos.current = -1;
    setLine("");
    stick.current = true;
    onRun(l);
  };

  const prompt = mode === "artisan" ? "php artisan" : ">>>";

  return (
    <div className="lv-console" onClick={() => window.getSelection()?.isCollapsed && inputRef.current?.focus({ preventScroll: true })}>
      <div
        ref={outRef}
        className="lv-console-out os-scroll"
        aria-live="polite"
        aria-label="Console output"
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
        }}
      >
        {entries.map((e) =>
          e.kind === "cmd" ? (
            <div key={e.id} className="lv-c-cmd">
              {e.text}
            </div>
          ) : e.kind === "sys" ? (
            <div key={e.id} className="lv-c-sys">
              {e.text}
            </div>
          ) : (
            <pre key={e.id} className="lv-c-out">
              {parseAnsi(e.text).map((r, i) => (
                <span
                  key={i}
                  style={{
                    color: r.color,
                    background: r.bg,
                    fontWeight: r.bold ? 700 : undefined,
                    opacity: r.dim ? 0.7 : undefined,
                    fontStyle: r.italic ? "italic" : undefined,
                    textDecoration: r.underline ? "underline" : undefined,
                  }}
                >
                  {r.text}
                </span>
              ))}
            </pre>
          ),
        )}
        {busy && <span className="lv-cursor" aria-hidden />}
      </div>
      <form
        className="lv-console-in"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label htmlFor="lv-console-input" className="lv-prompt">
          {prompt}
        </label>
        <input
          id="lv-console-input"
          ref={inputRef}
          value={line}
          disabled={disabled}
          placeholder={mode === "artisan" ? "route:list · migrate:fresh --seed · make:model Post -m · tinker" : "Package::count() · exit to leave"}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          onChange={(e) => setLine(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              const h = hist.current;
              if (!h.length) return;
              e.preventDefault();
              pos.current = Math.max(-1, Math.min(h.length - 1, pos.current + (e.key === "ArrowUp" ? 1 : -1)));
              setLine(pos.current < 0 ? "" : h[pos.current]);
            } else if (e.key === "l" && e.ctrlKey) {
              e.preventDefault();
              onClear();
            }
          }}
        />
        <button type="submit" className="os-btn lv-mini" disabled={disabled || busy || !line.trim()}>
          Run
        </button>
      </form>
    </div>
  );
}
