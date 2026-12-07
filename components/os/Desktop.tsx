// MateffyOS: one persistent desktop for /about, /projects, /research and
// /contact. The wallpaper (ProjectsBackdrop in App), this scroller, the
// taskbar and the start menu stay mounted across all of them; only the window
// set changes.
//
// Switching pages, per window:
//   1. the outgoing windows minimize into their taskbar buttons (staggered),
//      while the incoming page mounts invisibly in a staging layer;
//   2. the outgoing taskbar buttons fade down, the incoming ones slide up;
//   3. the incoming windows spring out of their (new) buttons, in order.
// All motion is WAAPI transform/opacity (see anim.ts), so it stays on the
// compositor while React works on the main thread.
import React, { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAboutPage } from "../about/AboutOS";
import { useDarkHeader, PERSON } from "../about/aboutData";
import { useProjectsPage } from "../projects/RetroOS";
import { useResearchPage } from "../research/ResearchOS";
import { useContactPage } from "../contact/ContactOS";
import { usePrivacyPage } from "../privacy/PrivacyOS";
import { Taskbar } from "./Taskbar";
import { AssistantHost, AssistantTray, summonAssistant } from "../assistant";
import { reducedMotion } from "./anim";
import { AppsMount } from "../apps/mount";
import { Screensaver, screensaverEntries } from "./screensaver";
import { shutDown } from "./shutdown";
import { APPS } from "../apps/registry";
import { closeAllApps, openApp } from "../apps/store";
import { TL } from "../transition/timeline";
import { Manager, MgrContext, PAGE_IDS, WMContext, type MenuEntry, type Offset, type PageId, type WM } from "./wm";
import "../projects/os.css";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Marks a page layer as mounted (its effects run after its windows') */
const PageLayer: React.FC<{ page: PageId; staged: boolean; onReady: (p: PageId) => void; children: React.ReactNode }> = ({
  page,
  staged,
  onReady,
  children,
}) => {
  useEffect(() => onReady(page), [page, onReady]);
  return (
    // data-staged, not a class: class changes make the Tailwind browser build
    // rescan the page, which would cost main-thread time mid-transition
    <div className="os-page" data-page={page} data-staged={staged || undefined} aria-hidden={staged || undefined} inert={staged}>
      {children}
    </div>
  );
};

const phase0 = (route: PageId | null) => !!route;

export const Desktop: React.FC<{ route: PageId | null; navigate: (path: string) => void }> = ({ route, navigate }) => {
  const mgrRef = useRef<Manager | null>(null);
  if (!mgrRef.current) mgrRef.current = new Manager();
  const mgr = mgrRef.current;

  const [shown, setShown] = useState<PageId | null>(route);
  // Pages stay mounted once visited (and the other one is pre-mounted while
  // idle), hidden in a staging layer: a page switch then only swaps layers.
  const [mounted, setMounted] = useState<PageId[]>(() => (route ? [route] : []));
  const [phase, setPhase] = useState<"boot" | "idle" | "switch">(route ? "boot" : "idle");
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  const [offsets, setOffsets] = useState<Record<string, Offset>>({});
  const [active, setActive] = useState<string | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  // true while windows pop in: project art waits, so the main thread is free
  const [settling, setSettling] = useState(phase0(route));

  const about = useAboutPage();
  const projects = useProjectsPage();
  const research = useResearchPage();
  const contact = useContactPage();
  const privacy = usePrivacyPage();
  const defs = useMemo(() => ({ about, projects, research, contact, privacy }), [about, projects, research, contact, privacy]);

  // z-order: a page's windows join the stack the first time it's shown
  const orderFor = (o: string[], p: PageId) => {
    const ids = defs[p].initialOrder;
    return ids.every((id) => o.includes(id)) ? o : [...o.filter((id) => !ids.includes(id)), ...ids];
  };
  const effOrder = shown ? orderFor(order, shown) : order;
  const effActive = active ?? (shown ? effOrder.filter((id) => defs[shown].initialOrder.includes(id) && !hidden.has(id)).pop() ?? null : null);

  mgr.s = {
    shown,
    order: effOrder,
    active: effActive,
    hidden,
    defs,
    setOrder: (u) => setOrder((o) => (typeof u === "function" ? u(shown ? orderFor(o, shown) : o) : u)),
    setActive,
    setHidden,
    setOffsets,
    navigate,
  };

  useDarkHeader(!!shown);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLElement>(null);
  useIsoLayoutEffect(() => {
    mgr.scroller = scrollerRef.current;
  });

  // ── staging: resolve when a page layer has mounted ──
  const readyRef = useRef(new Map<PageId, () => void>());
  const onReady = useCallback((p: PageId) => {
    readyRef.current.get(p)?.();
    readyRef.current.delete(p);
  }, []);
  const mountedRef = useRef(mounted);
  mountedRef.current = mounted;
  const mount = (p: PageId) => startTransition(() => setMounted((m) => (m.includes(p) ? m : [...m, p])));
  const stage = (p: PageId) =>
    new Promise<void>((resolve) => {
      if (mountedRef.current.includes(p)) return resolve();
      readyRef.current.set(p, resolve);
      // one painted frame with the out-animation running before mounting
      requestAnimationFrame(() => setTimeout(() => mount(p), 0));
    });
  // After a page has booted, quietly mount the other pages one by one while
  // the browser is idle, so later switches are instant layer swaps
  const prefetching = useRef(false);
  const prefetch = () => {
    if (prefetching.current) return;
    prefetching.current = true;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const idle = (cb: () => void) => (w.requestIdleCallback ? w.requestIdleCallback(cb, { timeout: 3000 }) : cb());
    const next = () => {
      const p = PAGE_IDS.find((x) => !mountedRef.current.includes(x));
      if (!p) return;
      idle(() => {
        mount(p);
        setTimeout(next, 900);
      });
    };
    setTimeout(next, 1500);
  };

  // ── route changes ──
  const run = useRef({
    target: route,
    gen: 0,
    out: null as null | { page: PageId; anims: Animation[]; done: Promise<void> },
    bar: null as Animation | null,
  });
  const slideBar = (dir: "up" | "down", delay = 0) => {
    const bar = barRef.current;
    if (!bar || reducedMotion()) return null;
    bar.getAnimations().forEach((a) => a.cancel());
    const hidden = { transform: "translateY(140%)", opacity: 0 };
    const shownKf = { transform: "none", opacity: 1 };
    return bar.animate(dir === "up" ? [hidden, shownKf] : [shownKf, hidden], {
      duration: dir === "up" ? TL.BAR_IN : TL.BAR_OUT,
      delay,
      easing: dir === "up" ? "cubic-bezier(0.2, 0.8, 0.3, 1)" : "cubic-bezier(0.5, 0, 0.75, 0)",
      fill: dir === "up" ? "backwards" : "forwards",
    });
  };
  const pendingIn = useRef<null | { page: PageId; fromHome: boolean }>(null);

  useIsoLayoutEffect(() => {
    const r = run.current;
    if (route === r.target) return;
    r.target = route;
    const g = ++r.gen;
    const from = mgr.s.shown;

    // Came back to the page that is still on screen (switch interrupted)
    if (route && route === from) {
      if (r.bar) {
        r.bar.reverse();
        r.bar = null;
      }
      if (r.out) {
        for (const a of r.out.anims) {
          if (a.playState === "running") {
            a.reverse();
            a.finished.then(() => a.cancel(), () => undefined);
          } else a.cancel();
        }
        r.out = null;
      }
      setPhase("idle");
      return;
    }

    setPhase("switch");
    if (from && (!r.out || r.out.page !== from)) r.out = { page: from, ...mgr.pageOut(from, !route) };
    const out = r.out?.done ?? Promise.resolve();

    if (!route) {
      // Leaving the desktop: the taskbar drops away right away, together
      // with the windows shrinking down (pageOut measured the buttons first)
      if (from && !r.bar) r.bar = slideBar("down");
      const barDone = r.bar ? r.bar.finished.catch(() => undefined) : Promise.resolve();
      Promise.all([out, barDone]).then(() => {
        if (g !== r.gen) return;
        r.bar = null;
        r.out = null;
        setShown(null);
        setPhase("idle");
      });
      return;
    }

    const ready = stage(route);
    // From home: wait for the scene to clear and the logo to glide into the
    // corner (~0.9s), so the desktop boots into an empty wallpaper
    const settle = from ? Promise.resolve() : new Promise((res) => setTimeout(res, TL.DESKTOP_BOOT));
    Promise.all([out, ready, settle]).then(async () => {
      if (g !== r.gen) return;
      if (from) await mgr.groupsOut(from);
      if (g !== r.gen) return;
      r.out = null;
      pendingIn.current = { page: route, fromHome: !from };
      setSettling(true);
      setShown(route);
      setActive(null);
    });
  }, [route]);

  // Swap done: the incoming page is live, pop its windows out of the taskbar
  useIsoLayoutEffect(() => {
    const p = pendingIn.current;
    if (!p || p.page !== shown) return;
    pendingIn.current = null;
    if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
    // Measure (pageIn) before the taskbar buttons start moving
    if (p.fromHome) {
      mgr.pageIn(shown!, TL.WIN_POP_AFTER_BAR).then(() => (setSettling(false), openPending(), prefetch()));
      slideBar("up");
    } else {
      mgr.pageIn(shown!, 0).then(() => (setSettling(false), openPending(), prefetch()));
      mgr.groupsIn(shown!);
    }
    setPhase("idle");
  }, [shown]);

  // First load straight onto /about or /projects: windows boot from the taskbar
  useEffect(() => {
    if (phase !== "boot" || !shown) return;
    let alive = true;
    const fonts = document.fonts?.ready ?? Promise.resolve();
    Promise.race([fonts, new Promise((r) => setTimeout(r, 300))]).then(() =>
      setTimeout(() => {
        if (!alive) return;
        // taskbar slides up, the windows pop out of it as it arrives. The
        // windows are hidden (CSS) until the phase leaves "boot", so leave it
        // even if an animation call throws on some browser.
        try {
          mgr.pageIn(shown, TL.WIN_POP_AFTER_BAR).then(() => (setSettling(false), prefetch()));
          slideBar("up");
        } catch (e) {
          console.warn("MateffyOS boot animation failed", e);
          setSettling(false);
        } finally {
          setPhase("idle");
        }
      }, TL.DESKTOP_BOOT_DIRECT),
    );
    return () => {
      alive = false;
    };
  }, []);

  const openPending = () => {
    const p = mgr.pendingOpen;
    mgr.pendingOpen = null;
    if (p && mgr.pageOf(p.id) === mgr.s.shown) void mgr.open(p.id, p.opts);
  };

  const wm: WM = useMemo(
    () => ({ mgr, shown, order: effOrder, active: effActive, hidden, offsets, settling }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mgr, shown, effOrder.join("|"), effActive, hidden, offsets, settling],
  );

  // ── start menu (windows of every page + site navigation) ──
  const startEntries = (): MenuEntry[] => {
    const win = (id: string, bold = false): MenuEntry => {
      const m = mgr.meta(id)!;
      return { kind: "item", label: m.short, icon: m.icon, bold, onSelect: () => void mgr.open(id) };
    };
    const app = (section: "programs" | "games"): MenuEntry[] =>
      APPS.filter((a) => a.section === section).map(
        (a): MenuEntry =>
          a.kind === "remote" && a.ownTab
            ? { kind: "link", label: a.short, icon: a.icon, hint: "web", href: a.src }
            : {
                kind: "item",
                label: a.short,
                icon: a.icon,
                hint: a.kind === "remote" ? "web" : undefined,
                onSelect: () => openApp(a.id),
              },
      );
    return [
      { kind: "title", label: "About me" },
      ...about.windows.map((w) => win(w.id)),
      { kind: "sep" },
      { kind: "title", label: "Projects" },
      win("explorer", true),
      ...projects.windows.filter((w) => w.id !== "explorer").map((w) => win(w.id)),
      { kind: "sep" },
      { kind: "title", label: "Research" },
      ...research.windows.map((w, i) => win(w.id, i === 0)),
      { kind: "sep" },
      { kind: "title", label: "Contact" },
      ...contact.windows.map((w, i) => win(w.id, i === 0)),
      { kind: "sep" },
      { kind: "title", label: "Programs" },
      ...app("programs"),
      { kind: "sep" },
      { kind: "title", label: "Games" },
      ...app("games"),
      { kind: "sep" },
      ...screensaverEntries(),
      { kind: "sep" },
      { kind: "item", label: "Privacy & Imprint", icon: "doc", onSelect: () => navigate("/privacy") },
      { kind: "item", label: "Help (ask Clippo)", icon: "clippo", onSelect: () => summonAssistant("open") },
      { kind: "item", label: "Shut down…", icon: "power", onSelect: () => shutDown(() => navigate("/")) },
    ];
  };
  const startHeader = (
    <div className="flex items-center gap-2 px-2 pt-2 pb-2 border-b border-[#9583ad] shadow-[0_1px_0_#fffaff]">
      <img src={PERSON.portrait.pixelHead} alt="" width={36} height={36} className="ao-avatar" />
      <span className="text-[12px] font-bold">{PERSON.name}</span>
    </div>
  );
  // the tray's "clock" corner: the privacy policy
  const year = (
    <a
      href="/privacy"
      className="os-tray-link"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate("/privacy");
      }}
    >
      Privacy
    </a>
  );

  // Programs close when leaving the desktop
  useEffect(() => {
    if (!shown) closeAllApps();
  }, [shown]);

  if (!mounted.length) return null;
  const barDef = shown ? defs[shown] : null;

  return (
    <MgrContext.Provider value={mgr}>
    <WMContext.Provider value={wm}>
      <div className="os-desktop fixed inset-0 z-20" data-phase={shown ? phase : "off"}>
        <div ref={scrollerRef} className="os-scroller absolute inset-0 overflow-y-auto overflow-x-hidden">
          <div className="os-root font-mono relative">
            {mounted.map((p) => (
              <PageLayer key={p} page={p} staged={p !== shown} onReady={onReady}>
                {defs[p].content}
              </PageLayer>
            ))}
          </div>
        </div>
        {/* Outside the scroller (whose fade mask would clip them): program
            windows, then the taskbar and Clippo above them */}
        <div className="os-root font-mono contents">
          {barDef && <AppsMount />}
          {barDef && (
            <Taskbar
              key="taskbar"
              def={barDef}
              barRef={barRef}
              start={{ entries: startEntries, header: startHeader }}
              year={year}
              assistant={<AssistantTray />}
            />
          )}
          {barDef && <AssistantHost route={shown} ready={!settling && phase === "idle"} />}
          {barDef && <Screensaver />}
        </div>
      </div>
    </WMContext.Provider>
    </MgrContext.Provider>
  );
};

