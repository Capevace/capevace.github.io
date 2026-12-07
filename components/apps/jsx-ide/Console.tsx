// The console pane under the preview: what the preview logged (forwarded by
// the harness), repeated lines collapsed into a count like in DevTools.
import React, { useEffect, useRef } from "react";

export type Line = { id: number; level: string; text: string; count: number };

const ICON: Record<string, string> = { error: "✖", warn: "▲", info: "ℹ", debug: "·", log: "›" };

export function ConsolePane({ lines, open, onToggle, onClear }: { lines: Line[]; open: boolean; onToggle: () => void; onClear: () => void }) {
  const listRef = useRef<HTMLDivElement>(null);
  const errors = lines.reduce((n, l) => n + (l.level === "error" ? l.count : 0), 0);
  const total = lines.reduce((n, l) => n + l.count, 0);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, open]);

  return (
    <div className="jx-console" data-open={open || undefined}>
      <div className="jx-console-head">
        <button type="button" className="jx-console-toggle" onClick={onToggle} aria-expanded={open}>
          <span className="jx-caret" aria-hidden="true">
            {open ? "▾" : "▸"}
          </span>
          Console
          {total > 0 && <span className="jx-count">{total > 999 ? "999+" : total}</span>}
          {errors > 0 && <span className="jx-count jx-count-err">{errors} ✖</span>}
        </button>
        {open && (
          <button type="button" className="os-btn jx-mini" onClick={onClear}>
            Clear
          </button>
        )}
      </div>
      {open && (
        <div ref={listRef} className="jx-console-list os-scroll" role="log" aria-live="polite">
          {lines.length === 0 && <div className="jx-line jx-empty">console.log() output shows up here.</div>}
          {lines.map((l) => (
            <div key={l.id} className="jx-line" data-level={l.level}>
              <span className="jx-line-icon" aria-hidden="true">
                {ICON[l.level] ?? "›"}
              </span>
              <span className="jx-line-text">{l.text}</span>
              {l.count > 1 && <span className="jx-line-count">{l.count}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
