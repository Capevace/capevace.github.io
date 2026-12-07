// MS-DOS Prompt for MateffyOS: wterm renders, our own COMMAND.COM and a
// just-bash "WSL" run the commands. See session.ts for the flow.
import { useEffect, useRef } from "react";
import { Terminal, type TerminalHandle } from "@wterm/react";
import type { WTerm } from "@wterm/dom";
import "@wterm/react/css";
import "./terminal.css";
import { openApp } from "../store";
import { assistantBus } from "../../assistant/bus";
import { Session } from "./session";

const loadBackend = () => import("./backend").then((m) => m.createBackend());

export default function TerminalApp({ active, close, linux = false }: { active: boolean; close: () => void; linux?: boolean }) {
  const ref = useRef<TerminalHandle>(null);
  const session = useRef<Session | null>(null);
  const closeRef = useRef(close);
  closeRef.current = close;
  const activeRef = useRef(active);
  activeRef.current = active;

  const onReady = (wt: WTerm) => {
    session.current?.dispose();
    const s = new Session(
      { write: (d) => wt.write(d), cols: () => wt.cols, rows: () => wt.rows },
      {
        close: () => closeRef.current(),
        launchApp: (id) => openApp(id),
        summonClippo: () => assistantBus.emit("open"),
      },
      loadBackend,
      linux,
    );
    session.current = s;
    void s.run();
    // init() focuses the input; give it back unless this window is the active one
    if (activeRef.current) wt.focus();
    else if (wt.element.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  };

  useEffect(() => () => session.current?.dispose(), []);

  // Keyboard only while the window is focused.
  useEffect(() => {
    const el = ref.current?.instance?.element;
    if (active) ref.current?.focus();
    else if (el && el.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  }, [active]);

  return (
    <div className="mos-dos">
      <Terminal
        ref={ref}
        autoResize
        cursorBlink
        aria-label="MS-DOS Prompt"
        onReady={onReady}
        onData={(d) => session.current?.feed(d)}
      />
    </div>
  );
}
