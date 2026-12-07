// MateffyOS window manager: one desktop shared by /about, /projects,
// /research and /contact.
// Pages contribute "window sets" (PageDef); the manager keeps z-order, focus,
// minimized windows and drag offsets for all of them, and runs the
// minimize/restore animations between windows and their taskbar buttons.
import React, { createContext, useContext, useRef } from "react";
import type { IconName } from "./pix";
import { TL } from "../transition/timeline";
import { animateFrom, animateTo, finished, inView, reducedMotion, stopAnims, zoomOf } from "./anim";

export type PageId = "about" | "projects" | "research" | "contact" | "privacy";
/** Every desktop page, in nav order (also the idle pre-mount order) */
export const PAGE_IDS: PageId[] = ["about", "projects", "research", "contact", "privacy"];
export type Offset = { dx: number; dy: number };
export const NO_OFFSET: Offset = { dx: 0, dy: 0 };
export const DESKTOP_MQ = "(min-width: 1024px)";
export const isDesktop = () => window.matchMedia(DESKTOP_MQ).matches;

export const PAGE_PATH: Record<PageId, string> = {
  about: "/about",
  projects: "/projects",
  research: "/research",
  contact: "/contact",
  privacy: "/privacy",
};

export type MenuEntry =
  | {
      kind: "item";
      label: string;
      icon?: IconName;
      /** right-aligned secondary text (a year, a count) */
      hint?: string;
      bold?: boolean;
      /** small marker before the hint, e.g. ★ for windows on the desktop */
      mark?: string;
      onSelect: () => void;
    }
  | { kind: "link"; label: string; icon?: IconName; hint?: string; href: string }
  /** Win9x checked menu item (a setting): ✓ in the icon column when on */
  | { kind: "check"; label: string; checked: boolean; onSelect: () => void }
  | { kind: "sep" }
  | { kind: "title"; label: string };

export interface WinMeta {
  id: string;
  /** title bar text */
  title: string;
  /** taskbar / menu text */
  short: string;
  icon: IconName;
  /** taskbar group the window minimizes into */
  group: string;
}

export interface TaskGroup {
  id: string;
  label: string;
  icon: IconName;
  /** number shown on the button (e.g. projects in a category) */
  count?: number;
  /** what `count` counts, for screen readers (default "projects") */
  countNoun?: string;
  /** windows that belong to this button */
  windows: string[];
  /** upward menu; without one the button toggles its only window */
  menu?: (mgr: Manager) => MenuEntry[];
  /** accessible description of what's behind the button */
  title: string;
}

export interface PageDef {
  id: PageId;
  windows: WinMeta[];
  groups: TaskGroup[];
  /** initial z-order (last = front) */
  initialOrder: string[];
  /** extra tray content (e.g. the art toggle on /projects) */
  tray?: React.ReactNode;
  /** the page's windows (a memoized element) */
  content: React.ReactElement;
}

export interface OpenOpts {
  /** element inside the window to scroll to instead of the window itself */
  target?: () => HTMLElement | null;
  /** element to focus instead of the window */
  focus?: () => HTMLElement | null;
}

interface Snapshot {
  shown: PageId | null;
  order: string[];
  active: string | null;
  hidden: ReadonlySet<string>;
  defs: Record<PageId, PageDef>;
  setOrder: React.Dispatch<React.SetStateAction<string[]>>;
  setActive: React.Dispatch<React.SetStateAction<string | null>>;
  setHidden: React.Dispatch<React.SetStateAction<ReadonlySet<string>>>;
  setOffsets: React.Dispatch<React.SetStateAction<Record<string, Offset>>>;
  navigate: (path: string) => void;
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

/**
 * Imperative side of the window manager. Holds DOM refs and runs animations;
 * React state lives in <Desktop> and is mirrored into `s` on every render.
 */
export class Manager {
  els = new Map<string, HTMLElement>();
  buttons = new Map<string, HTMLElement>();
  listeners = new Map<string, Set<(msg: unknown) => void>>();
  pendingPop = new Map<string, OpenOpts | undefined>();
  pendingOpen: { id: string; opts?: OpenOpts } | null = null;
  scroller: HTMLElement | null = null;
  s!: Snapshot;

  // ── lookup ──
  pageOf(id: string): PageId | null {
    for (const d of Object.values(this.s.defs)) if (d.windows.some((w) => w.id === id)) return d.id;
    return null;
  }
  meta(id: string) {
    for (const d of Object.values(this.s.defs)) {
      const w = d.windows.find((x) => x.id === id);
      if (w) return w;
    }
    return null;
  }
  buttonKey = (page: PageId, group: string) => `${page}:${group}`;
  buttonFor(id: string) {
    const page = this.pageOf(id);
    const m = this.meta(id);
    if (!page || !m) return null;
    return this.buttons.get(this.buttonKey(page, m.group)) ?? null;
  }
  buttonRect(id: string) {
    const b = this.buttonFor(id);
    if (!b || !b.offsetWidth) return null;
    return b.getBoundingClientRect();
  }

  register = (id: string, el: HTMLElement | null) => {
    if (el) this.els.set(id, el);
    else this.els.delete(id);
  };
  registerButton = (key: string, el: HTMLElement | null) => {
    if (el) this.buttons.set(key, el);
    else this.buttons.delete(key);
  };

  // ── messages to window bodies (select a project, switch a tab, …) ──
  send = (id: string, msg: unknown) => this.listeners.get(id)?.forEach((fn) => fn(msg));
  listen(id: string, fn: (msg: unknown) => void) {
    let set = this.listeners.get(id);
    if (!set) this.listeners.set(id, (set = new Set()));
    set.add(fn);
    return () => {
      set!.delete(fn);
    };
  }

  // ── focus / z-order ──
  focus = (id: string) => {
    this.s.setActive((a) => (a === id ? a : id));
    this.s.setOrder((o) => (o[o.length - 1] === id ? o : [...o.filter((x) => x !== id), id]));
  };
  move = (id: string, o: Offset) => this.s.setOffsets((m) => ({ ...m, [id]: o }));

  /** Topmost visible window of a page */
  topOf(page: PageId, hidden: ReadonlySet<string> = this.s.hidden, except?: string) {
    const ids = new Set(this.s.defs[page].windows.map((w) => w.id));
    const rest = this.s.order.filter((x) => ids.has(x) && !hidden.has(x) && x !== except);
    return rest[rest.length - 1] ?? null;
  }

  // ── minimize ──
  minimize = (id: string) => {
    const el = this.els.get(id);
    const page = this.pageOf(id);
    if (!el || !page || this.s.hidden.has(id)) return;
    const hadFocus = el.contains(document.activeElement);
    const commit = () => {
      this.s.setHidden((h) => new Set(h).add(id));
      this.s.setActive((a) => (a === id ? this.topOf(page, this.s.hidden, id) : a));
      if (hadFocus) this.buttonFor(id)?.focus();
    };
    const to = this.buttonRect(id);
    if (!to || !inView(el, 0)) return commit();
    el.dataset.anim = "";
    animateTo(el, to, 0, TL.WIN_MIN)
      .finished.then(commit, () => undefined)
      .finally(() => delete el.dataset.anim);
  };

  /** Called by a window after React has hidden it: drop the held end state */
  afterHide(id: string) {
    const el = this.els.get(id);
    if (el) stopAnims(el);
  }

  // ── open / restore ──
  /**
   * Show a window: restore it if minimized (popping out of its taskbar
   * button), bring it to the front, scroll it (or a target inside it) into
   * view and focus it. Windows of the other OS page navigate there first.
   */
  open = async (id: string, opts?: OpenOpts) => {
    const page = this.pageOf(id);
    if (!page) return;
    if (page !== this.s.shown) {
      this.pendingOpen = { id, opts };
      this.s.navigate(PAGE_PATH[page]);
      return;
    }
    const el = this.els.get(id);
    if (!el) return;
    this.focus(id);
    if (this.s.hidden.has(id)) {
      // Scroll to the empty slot first (desktop), then pop the window in
      if (isDesktop() && !inView(el, 120)) await this.scrollTo(el);
      this.pendingPop.set(id, opts);
      this.s.setHidden((h) => {
        const n = new Set(h);
        n.delete(id);
        return n;
      });
      return;
    }
    const target = opts?.target?.() ?? el;
    if (!fullyInView(target)) await this.scrollTo(target);
    (opts?.focus?.() ?? el).focus({ preventScroll: true });
  };

  /** Called by a window right after React un-hid it (layout effect) */
  afterShow(id: string) {
    if (!this.pendingPop.has(id)) return;
    const opts = this.pendingPop.get(id);
    this.pendingPop.delete(id);
    const el = this.els.get(id);
    if (!el) return;
    if (!inView(el, 80) && this.scroller) this.scroller.scrollTop += scrollDelta(el);
    animateFrom(el, this.buttonRect(id));
    const t = opts?.target?.();
    if (t && !fullyInView(t)) void this.scrollTo(t);
    (opts?.focus?.() ?? el).focus({ preventScroll: true });
  }

  /** Smooth-scroll the desktop so `el` sits just below the header fade */
  scrollTo(el: HTMLElement) {
    const sc = this.scroller;
    if (!sc) return Promise.resolve();
    const top = Math.max(0, sc.scrollTop + scrollDelta(el));
    if (Math.abs(top - sc.scrollTop) < 4) return Promise.resolve();
    return new Promise<void>((resolve) => {
      let done = false;
      const end = () => {
        if (done) return;
        done = true;
        sc.removeEventListener("scrollend", end);
        resolve();
      };
      sc.addEventListener("scrollend", end);
      setTimeout(end, 700);
      sc.scrollTo({ top, behavior: reducedMotion() ? "auto" : "smooth" });
    });
  }

  /** Taskbar group button: toggle its single window (no menu) */
  toggle = (id: string) => {
    if (!this.s.hidden.has(id) && this.s.active === id && this.els.get(id) && inView(this.els.get(id)!)) {
      this.minimize(id);
    } else void this.open(id);
  };

  // ── page transitions ──

  /** Minimize every visible window of the page into its button (staggered) */
  pageOut(page: PageId, leaving = false) {
    const anims: Animation[] = [];
    const ids = this.visibleIds(page);
    let i = 0;
    for (const id of ids) {
      const el = this.els.get(id)!;
      const to = this.buttonRect(id);
      if (!to || !inView(el, -60)) {
        anims.push(el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: "forwards", id: "os" }));
        continue;
      }
      el.dataset.anim = "";
      anims.push(
        animateTo(el, to, i++ * (leaving ? TL.WIN_MIN_LEAVE_STAGGER : TL.WIN_MIN_STAGGER), leaving ? TL.WIN_MIN_LEAVE : TL.WIN_MIN),
      );
    }
    return { anims, done: finished(anims) };
  }

  /** Pop the page's visible windows out of their buttons, in order */
  pageIn(page: PageId, baseDelay = 0) {
    const anims: Animation[] = [];
    let i = 0;
    // drop any held minimize state first, so we measure real positions
    for (const w of this.s.defs[page].windows) {
      const el = this.els.get(w.id);
      if (!el) continue;
      delete el.dataset.anim;
      stopAnims(el);
    }
    for (const id of this.visibleIds(page)) {
      const el = this.els.get(id)!;
      if (!inView(el, -60)) continue; // anything on screen at all animates
      anims.push(...animateFrom(el, this.buttonRect(id), baseDelay + i++ * TL.WIN_POP_STAGGER));
    }
    return finished(anims);
  }

  /** Visible windows of a page in z-order from the back (= pop order) */
  visibleIds(page: PageId) {
    return this.s.defs[page].windows
      .map((w) => w.id)
      .filter((id) => this.els.has(id) && !this.s.hidden.has(id))
      .sort((a, b) => {
        const ea = this.els.get(a)!.getBoundingClientRect();
        const eb = this.els.get(b)!.getBoundingClientRect();
        return ea.top - eb.top || ea.left - eb.left;
      });
  }

  /** Fade the current page's taskbar buttons out (before the switch) */
  groupsOut(page: PageId) {
    const anims: Animation[] = [];
    if (reducedMotion()) return Promise.resolve();
    for (const g of this.s.defs[page].groups) {
      const b = this.buttons.get(this.buttonKey(page, g.id));
      if (b)
        anims.push(
          b.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(6px) scale(0.92)" }], {
            duration: TL.GROUPS_OUT,
            easing: "ease-in",
            fill: "forwards",
            id: "os",
          }),
        );
    }
    return finished(anims);
  }

  /** New page's taskbar buttons slide up into place */
  groupsIn(page: PageId) {
    if (reducedMotion()) return;
    this.s.defs[page].groups.forEach((g, i) => {
      const b = this.buttons.get(this.buttonKey(page, g.id));
      b?.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], {
        duration: TL.GROUPS_IN,
        delay: i * TL.GROUPS_IN_STAGGER,
        easing: "cubic-bezier(0.2, 0.8, 0.3, 1)",
        fill: "backwards",
        id: "os",
      });
    });
  }

  nextFrame = nextFrame;
}

/** How far to scroll so `el` starts right below the header fade */
function scrollDelta(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return r.top - (window.innerWidth >= 1024 ? 230 : 200);
}

function fullyInView(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return r.top >= 190 && r.bottom <= window.innerHeight - 70;
}

// ── React context ──────────────────────────────────────────────────────────

export interface WM {
  mgr: Manager;
  shown: PageId | null;
  order: string[];
  active: string | null;
  hidden: ReadonlySet<string>;
  offsets: Record<string, Offset>;
  /** windows are popping in (boot / page switch): heavy bodies wait */
  settling: boolean;
}

export const WMContext = createContext<WM | null>(null);
/** Window manager state + manager: re-renders on every focus/minimize/move */
export const useWM = () => useContext(WMContext)!;
/** Just the (stable) manager: for bodies that only call actions */
export const MgrContext = createContext<Manager | null>(null);
export const useMgr = () => useContext(MgrContext)!;

/** Subscribe a window body to messages sent to its window */
export function useWindowMessages(id: string, fn: (msg: unknown) => void) {
  const mgr = useMgr();
  const ref = useRef(fn);
  ref.current = fn;
  React.useEffect(() => mgr.listen(id, (m) => ref.current(m)), [mgr, id]);
}

// ── Dragging ───────────────────────────────────────────────────────────────

/**
 * Pointer-driven window drag (desktop only). Moves the window through CSS
 * variables while the pointer is down and commits the offset on release, so
 * nothing runs between drags.
 */
export function useWindowDrag(offset: Offset, onCommit: (o: Offset) => void, bounded: boolean) {
  const winRef = useRef<HTMLElement | null>(null);
  const drag = useRef<{ id: number; sx: number; sy: number; z: number; dx: number; dy: number; min: Offset; max: Offset } | null>(
    null,
  );

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    const el = winRef.current;
    if (!el || e.button !== 0 || (e.target as HTMLElement).closest("button,a")) return;
    if (!isDesktop()) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    // Bounds in the desktop's own (unzoomed) CSS px: the window may move
    // anywhere on its page's desktop area as long as part of the title bar
    // stays reachable. z converts pointer (viewport) px into those px.
    const z = zoomOf(el);
    const area = (el.closest(".os-area, .ao-area, .pg-area") as HTMLElement | null) ?? el.parentElement!;
    const er = el.getBoundingClientRect();
    const ar = area.getBoundingClientRect();
    const left = (er.left - ar.left) / z - offset.dx;
    const top = (er.top - ar.top) / z - offset.dy;
    const w = el.offsetWidth;
    const aw = ar.width / z;
    const ah = ar.height / z;
    const min = { dx: -left - w + 140, dy: bounded ? -top : -top - 400 };
    const max = { dx: aw - left - 140, dy: bounded ? ah - top - 40 : ah - top + 400 };
    drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, z, dx: offset.dx, dy: offset.dy, min, max };
    el.classList.add("os-dragging");
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const d = drag.current;
    const el = winRef.current;
    if (!d || !el || e.pointerId !== d.id) return;
    d.dx = Math.min(d.max.dx, Math.max(d.min.dx, offset.dx + (e.clientX - d.sx) / d.z));
    d.dy = Math.min(d.max.dy, Math.max(d.min.dy, offset.dy + (e.clientY - d.sy) / d.z));
    el.style.setProperty("--dx", `${d.dx}px`);
    el.style.setProperty("--dy", `${d.dy}px`);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    winRef.current?.classList.remove("os-dragging");
    if (d.dx !== offset.dx || d.dy !== offset.dy) onCommit({ dx: d.dx, dy: d.dy });
  };

  return { winRef, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp } };
}
