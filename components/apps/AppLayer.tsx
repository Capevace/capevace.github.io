// Program windows over the MateffyOS desktop: floating, draggable and
// resizable on desktop widths, filling the screen above the taskbar on phones.
// They stay open across OS pages and have no taskbar button; closing a window
// unmounts the program (stops the game, drops the iframe).
import React, { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Pix } from "../os/pix";
import { appById, type AppDef, type AppProps } from "./registry";
import { area, blurApps, closeApp, focusApp, topOf, updateApp, useApps, type AppWin } from "./store";
import "./apps.css";

const PHONE_MQ = "(max-width: 1023px)";
const MIN = { w: 280, h: 220 };

/** One lazy component per program, created on first open */
const LAZY = new Map<string, React.LazyExoticComponent<React.ComponentType<AppProps>>>();
const lazyOf = (def: AppDef & { kind: "component" }) => {
  let c = LAZY.get(def.id);
  if (!c) LAZY.set(def.id, (c = React.lazy(def.load)));
  return c;
};

export const AppLayer: React.FC = () => {
  const { wins, active } = useApps();
  const layerRef = useRef<HTMLDivElement>(null);
  const [phone, setPhone] = useState(() => typeof window !== "undefined" && window.matchMedia(PHONE_MQ).matches);

  // Track the area the windows may use
  useLayoutEffect(() => {
    const el = layerRef.current;
    if (!el) return;
    const mq = window.matchMedia(PHONE_MQ);
    const measure = () => {
      area.w = el.clientWidth;
      area.h = el.clientHeight;
      area.phone = mq.matches;
      setPhone(mq.matches);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    mq.addEventListener("change", measure);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", measure);
    };
  }, []);

  // Focus follows clicks: outside every program window the programs lose the
  // keyboard; a click into a program's iframe never reaches this document, so
  // that shows up as the window losing focus to the iframe instead.
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest?.(".app-win")) blurApps();
    };
    const onBlur = () =>
      setTimeout(() => {
        const f = document.activeElement;
        const win = f instanceof HTMLIFrameElement ? f.closest<HTMLElement>(".app-win") : null;
        if (win?.dataset.app) focusApp(win.dataset.app);
      }, 0);
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  // Phones: a program fills the screen, so the site header (logo + nav,
  // which sit above the desktop) steps aside while one is open
  const anyOpen = wins.length > 0;
  useEffect(() => {
    const root = document.documentElement;
    if (anyOpen) root.dataset.appOpen = "";
    else delete root.dataset.appOpen;
    return () => {
      delete root.dataset.appOpen;
    };
  }, [anyOpen]);

  return (
    <div ref={layerRef} className="app-layer" data-has-wins={wins.length > 0 || undefined}>
      {wins.map((w, i) => {
        const def = appById(w.id);
        if (!def) return null;
        if (def.bare && def.kind === "component") return <BareApp key={w.id} def={def} />;
        return <AppWindow key={w.id} win={w} def={def} z={i} active={active === w.id} phone={phone} />;
      })}
    </div>
  );
};

const AppWindow: React.FC<{ win: AppWin; def: AppDef; z: number; active: boolean; phone: boolean }> = ({ win, def, z, active, phone }) => {
  const ref = useRef<HTMLElement>(null);
  const max = phone || win.max;
  const close = () => closeApp(win.id);

  // Pop in from the middle of where it will be
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate([{ opacity: 0, transform: "scale(0.94)" }, { opacity: 1, transform: "none" }], {
      duration: 160,
      easing: "cubic-bezier(0.2, 0.8, 0.3, 1)",
    });
  }, []);

  // Focus the window when it becomes active, so keys go to the program
  useEffect(() => {
    if (!active) return;
    const el = ref.current;
    if (el && !el.contains(document.activeElement)) {
      const frame = el.querySelector("iframe");
      (frame ?? el).focus({ preventScroll: true });
    }
  }, [active]);

  // Drag by the title bar / resize by the grip: move the element directly
  // while the pointer is down, commit on release
  const gesture = (kind: "move" | "size") => (e: React.PointerEvent) => {
    if (max || e.button !== 0 || (kind === "move" && (e.target as HTMLElement).closest("button"))) return;
    const el = ref.current!;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const layer = el.parentElement!;
    layer.dataset.dragging = "";
    const sx = e.clientX;
    const sy = e.clientY;
    let next = { x: win.x, y: win.y, w: win.w, h: win.h };
    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      if (kind === "move") {
        next.x = Math.min(area.w - 80, Math.max(80 - win.w, win.x + dx));
        next.y = Math.min(area.h - area.bottom - 30, Math.max(topOf(), win.y + dy));
        el.style.left = `${next.x}px`;
        el.style.top = `${next.y}px`;
      } else {
        next.w = Math.max(MIN.w, Math.min(area.w - win.x, win.w + dx));
        next.h = Math.max(MIN.h, Math.min(area.h - area.bottom - win.y, win.h + dy));
        el.style.width = `${next.w}px`;
        el.style.height = `${next.h}px`;
      }
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      delete layer.dataset.dragging;
      updateApp(win.id, next);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const titleId = `app-win-${win.id}`;
  const style: React.CSSProperties = max
    ? { left: 6, top: topOf(), right: 6, bottom: area.bottom, zIndex: 10 + z }
    : { left: win.x, top: win.y, width: win.w, height: win.h, zIndex: 10 + z };

  return (
    <section
      ref={ref}
      tabIndex={-1}
      role="dialog"
      aria-labelledby={titleId}
      data-app={win.id}
      onPointerDownCapture={() => focusApp(win.id)}
      onFocusCapture={() => !active && focusApp(win.id)}
      className={`app-win os-window flex flex-col ${active ? "os-active" : ""}`}
      style={style}
    >
      <div className="os-titlebar app-titlebar" onPointerDown={gesture("move")} onDoubleClick={() => !phone && updateApp(win.id, { max: !win.max })}>
        <Pix name={def.icon} size={16} />
        <h2 id={titleId} className="os-titlebar-text">
          {def.title}
        </h2>
        <div className="flex">
          {!phone && (
            <button
              type="button"
              className="os-cap"
              onClick={() => updateApp(win.id, { max: !win.max })}
              aria-label={win.max ? `Restore ${def.short}` : `Maximize ${def.short}`}
              title={win.max ? "Restore" : "Maximize"}
            >
              <Pix name={win.max ? "restore" : "max"} size={16} />
            </button>
          )}
          <button type="button" className="os-cap ml-[2px]" onClick={close} aria-label={`Close ${def.short}`} title="Close">
            <Pix name="close" size={16} />
          </button>
        </div>
      </div>
      <div className="app-body os-field-thin">
        <AppErrorBoundary name={def.short}>
          <AppBody def={def} active={active} close={close} />
        </AppErrorBoundary>
      </div>
      <div className="app-status">
        <span className="truncate">{def.kind === "remote" ? `Hosted on ${def.host}` : def.kind === "frame" ? "Self-hosted" : "MateffyOS"}</span>
        {def.credit && (
          <a href={def.credit.href} target="_blank" rel="noopener noreferrer" className="app-credit truncate">
            {def.credit.label} ↗
          </a>
        )}
        {!max && <span className="app-grip" onPointerDown={gesture("size")} aria-hidden="true" />}
      </div>
    </section>
  );
};

/** A program that draws its own windows (Webamp): just the component */
const BareApp: React.FC<{ def: AppDef & { kind: "component" } }> = ({ def }) => {
  const C = lazyOf(def);
  const close = () => closeApp(def.id);
  return (
    <AppErrorBoundary name={def.short}>
      <Suspense fallback={null}>
        <C active close={close} />
      </Suspense>
    </AppErrorBoundary>
  );
};

/** A program that fails to load or crashes takes down only its own window */
class AppErrorBoundary extends React.Component<{ name: string; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: unknown) {
    console.warn("MateffyOS program failed", e);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="app-notice">
        <p className="font-bold">{this.props.name} has performed an illegal operation and will be shut down.</p>
        <p>It may not have loaded completely. Check your connection and try again.</p>
        <button type="button" className="os-btn font-bold" onClick={() => location.reload()}>
          Reload page
        </button>
      </div>
    );
  }
}

const AppBody: React.FC<{ def: AppDef; active: boolean; close: () => void }> = ({ def, active, close }) => {
  const [consented, setConsented] = useState(false);
  if (def.kind === "component") {
    const C = lazyOf(def);
    return (
      <Suspense fallback={<div className="app-loading">Loading {def.short}…</div>}>
        <C active={active} close={close} />
      </Suspense>
    );
  }
  if (def.kind === "remote" && !consented) return <RemoteNotice def={def} onStart={() => setConsented(true)} />;
  if (def.kind === "remote" && def.crop) return <CroppedFrame def={def} crop={def.crop} />;
  return (
    <iframe
      src={def.src}
      title={def.title}
      className="app-frame"
      allow="autoplay; gamepad; pointer-lock; fullscreen 'none'"
      referrerPolicy="no-referrer"
    />
  );
};

/** An iframe showing only part of its page, scaled to fit the window body */
const CroppedFrame: React.FC<{ def: AppDef & { kind: "remote" }; crop: NonNullable<(AppDef & { kind: "remote" })["crop"]> }> = ({
  def,
  crop,
}) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const fit = () => setK(Math.min(el.clientWidth / crop.w, el.clientHeight / crop.h));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [crop.w, crop.h]);
  return (
    <div ref={boxRef} className="app-crop-box">
      <div className="app-crop" style={{ width: crop.w, height: crop.h, transform: `translate(-50%, -50%) scale(${k})` }}>
        <iframe
          src={def.src}
          title={def.title}
          className="app-frame"
          style={{ position: "absolute", left: -crop.x, top: -crop.y, width: crop.frameW, height: crop.frameH }}
          allow="autoplay; gamepad; pointer-lock; fullscreen 'none'"
          referrerPolicy="no-referrer"
          scrolling="no"
        />
      </div>
    </div>
  );
};

const RemoteNotice: React.FC<{ def: AppDef & { kind: "remote" }; onStart: () => void }> = ({ def, onStart }) => (
  <div className="app-notice">
    <Pix name={def.icon} size={48} />
    <p className="font-bold">{def.title}</p>
    <p>
      This program runs on <strong>{def.host}</strong>, not on this site. Starting it loads it from their server: your browser
      connects to {def.host}, which sees your IP address and may store data in your browser.
    </p>
    {def.note && <p className="app-notice-note">{def.note}</p>}
    <div className="flex flex-wrap justify-center gap-2 mt-1">
      <button type="button" className="os-btn font-bold" onClick={onStart} autoFocus>
        Start
      </button>
      <a className="os-btn" href={def.src} target="_blank" rel="noopener noreferrer">
        Open in new tab
      </a>
    </div>
  </div>
);
