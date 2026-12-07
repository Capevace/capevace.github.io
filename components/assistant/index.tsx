// Entry point for Clippo, the desktop assistant. This file is all the desktop
// loads up front: a tray button, a start-menu hook and a host that imports
// the real assistant (./Assistant) once the desktop has booted and the
// browser is idle, or right away when the visitor summons it.
import React, { useEffect, useState } from "react";
import type { PageId } from "../os/wm";
import { Pix } from "../os/pix";
import { assistantBus } from "./bus";

type Impl = React.ComponentType<{ route: PageId | null; ready: boolean }>;
let impl: Impl | null = null;
let loading: Promise<Impl> | null = null;
const load = () => (loading ??= import("./Assistant").then((m) => (impl = m.Assistant)));

/** Open Clippo (from the start menu); the tray button toggles */
export const summonAssistant = (kind: "open" | "toggle" = "open") => {
  assistantBus.emit(kind);
  void load();
};

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
  cancelIdleCallback?: (h: number) => void;
};

/** Mounts the assistant chunk once the desktop is idle (or when summoned) */
export const AssistantHost: React.FC<{ route: PageId | null; ready: boolean }> = ({ route, ready }) => {
  const [C, setC] = useState<Impl | null>(() => impl);

  useEffect(() => {
    if (C) return;
    let alive = true;
    const go = () => void load().then((c) => alive && setC(() => c));
    const unsub = assistantBus.subscribe(() => go());
    if (assistantBus.peek()) go();
    let t = 0;
    let idle = 0;
    const w = window as IdleWindow;
    if (route && ready)
      t = window.setTimeout(() => {
        idle = w.requestIdleCallback ? w.requestIdleCallback(go, { timeout: 5000 }) : (go(), 0);
      }, 2500);
    return () => {
      alive = false;
      unsub();
      window.clearTimeout(t);
      if (idle) w.cancelIdleCallback?.(idle);
    };
  }, [C, route, ready]);

  return C ? <C route={route} ready={ready} /> : null;
};

/** Tray icon: Clippo's face */
export const AssistantTray: React.FC = () => (
  <button
    type="button"
    data-clippo-tray=""
    className="flex-none -my-[2px] p-[1px] leading-none cursor-pointer focus-visible:outline-1 focus-visible:outline-dotted focus-visible:outline-[#1e1433]"
    aria-label="Clippo, the desktop assistant"
    title="Need help? Clippo is here. Unfortunately."
    onClick={() => summonAssistant("toggle")}
  >
    <Pix name="clippo" size={16} />
  </button>
);
