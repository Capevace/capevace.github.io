// Open program windows (components/apps): a tiny external store, so the Start
// menu can open a program from anywhere without threading props through.
import { useSyncExternalStore } from "react";
import { appById } from "./registry";

export type AppWin = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  max: boolean;
};

type State = { wins: AppWin[]; active: string | null };

let state: State = { wins: [], active: null };
const subs = new Set<() => void>();
const set = (next: State) => {
  state = next;
  subs.forEach((fn) => fn());
};

/** Area the windows live in (the desktop minus the taskbar), set by the layer */
export const area = { w: 1280, h: 800, bottom: 58, phone: false };
/** Desktop widths: room kept free at the top for the site header (logo + nav
    sit above the desktop layer); phones hide the header instead */
let header = 104;
/** Measure the header (logo incl. subtitle, nav) once a window opens */
export function measureHeader() {
  const desk = document.querySelector<HTMLElement>(".os-desktop");
  const top = desk?.getBoundingClientRect().top ?? 0;
  let bottom = 0;
  for (const sel of [".logo-stage", ".nav-icons ul"]) {
    const r = document.querySelector(sel)?.getBoundingClientRect();
    if (r && r.height) bottom = Math.max(bottom, r.bottom);
  }
  if (bottom) header = Math.round(bottom - top + 8);
}
export const topOf = () => (area.phone ? 6 : header);

/** Window chrome around the body: frame 2×3 px, title bar 26 px, status line 20 px */
export const CHROME = { w: 6, h: 6 + 26 + 20 };

export function openApp(id: string) {
  const def = appById(id);
  if (!def) return;
  const open = state.wins.find((w) => w.id === id);
  if (open) {
    focusApp(id);
    return;
  }
  // The layer may not be mounted yet (it loads with the first program)
  const desk = document.querySelector<HTMLElement>(".os-desktop");
  if (desk) {
    area.w = desk.clientWidth;
    area.h = desk.clientHeight;
  }
  area.phone = window.matchMedia("(max-width: 1023px)").matches;
  measureHeader();
  const availW = area.w - 24;
  const top = topOf();
  const availH = area.h - area.bottom - top - 12;
  const w = Math.min(def.w + CHROME.w, availW);
  const h = Math.min(def.h + CHROME.h, availH);
  const n = state.wins.length;
  const x = Math.min(Math.max(12, Math.round((area.w - w) / 2) + n * 28), area.w - w - 12);
  const y = Math.min(top + Math.max(0, Math.round((availH - h) / 2)) + n * 28, top + availH - h);
  set({ wins: [...state.wins, { id, x, y, w, h, max: area.phone }], active: id });
}

export function closeApp(id: string) {
  const wins = state.wins.filter((w) => w.id !== id);
  set({ wins, active: state.active === id ? (wins[wins.length - 1]?.id ?? null) : state.active });
}

export function closeAllApps() {
  if (state.wins.length) set({ wins: [], active: null });
}

/** Bring to front + focus */
export function focusApp(id: string) {
  const w = state.wins.find((x) => x.id === id);
  if (!w) return;
  if (state.active === id && state.wins[state.wins.length - 1] === w) return;
  set({ wins: [...state.wins.filter((x) => x !== w), w], active: id });
}

export function blurApps() {
  if (state.active) set({ ...state, active: null });
}

export function updateApp(id: string, patch: Partial<AppWin>) {
  set({ ...state, wins: state.wins.map((w) => (w.id === id ? { ...w, ...patch } : w)) });
}

export const useApps = () =>
  useSyncExternalStore(
    (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    () => state,
    () => state,
  );
