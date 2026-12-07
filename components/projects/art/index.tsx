// Registry of per-project art for the Retro OS windows. Each featured project
// has its own file (made individually); see kit.tsx for the contract.
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ProjectVisual, type Project } from "../shared";
import { useArtActivity, useArtClock, useArtMotion, type ArtProps } from "./kit";
import { BriefkastenArt } from "./briefkasten";
import { StrukturArt } from "./struktur";
import { DialektArt } from "./dialekt";
import { GesetzArt } from "./gesetz";
import { DatamarkArt } from "./datamark";
import { LaraperfArt } from "./laraperf";
import { OptiwireArt } from "./optiwire";
import { LaravelTenantsArt } from "./laravel-tenants";
import { LaravelRustWasmArt } from "./laravel-rust-wasm";
import { LaravelJobProgressArt } from "./laravel-job-progress";
import { LaravelIntrospectArt } from "./laravel-introspect";
import { ThesisDataWizardArt } from "./thesis-data-wizard";
import { BeerRobotArt } from "./beer-robot";
import { CabinetArt } from "./cabinet";
import { ChromeDinoArt } from "./chrome-dino";

const ART: Record<string, React.FC<ArtProps> | null> = {
  "Briefkasten": BriefkastenArt,
  "Struktur": StrukturArt,
  "Dialekt": DialektArt,
  "Gesetz": GesetzArt,
  "Datamark": DatamarkArt,
  "Laraperf": LaraperfArt,
  "Optiwire": OptiwireArt,
  "Laravel Tenants": LaravelTenantsArt,
  "laravel-rust-wasm": LaravelRustWasmArt,
  "Laravel Job Progress": LaravelJobProgressArt,
  "Laravel Introspect": LaravelIntrospectArt,
  "Thesis: Data Wizard": ThesisDataWizardArt,
  "beer-robot": BeerRobotArt,
  "Cabinet for Laravel": CabinetArt,
  "chrome-dino-machine-learning": ChromeDinoArt,
};

export const hasArt = (p: Project) => !!ART[p.name];

/** True inside a minimized MateffyOS window: its art stops animating */
export const ArtSuspendContext = createContext(false);

// Deferred mounting: on client-side navigation to /projects, mounting all
// twelve art pieces at once blocks the main thread for ~1s and makes the
// page transition stutter. After the app has mounted, art pieces start as an
// empty pane and mount one by one when the browser is idle (after the window
// transition). The prerendered page / first load renders them immediately,
// so hydration matches.
let appMounted = false;
export const markAppMounted = () => {
  appMounted = true;
};
const queue: Array<() => void> = [];
let draining = false;
const idle = (cb: () => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(cb, { timeout: 400 });
  else window.setTimeout(cb, 60);
};
function drain() {
  const next = queue.shift();
  if (!next) {
    draining = false;
    return;
  }
  next();
  idle(drain);
}
function enqueue(cb: () => void) {
  queue.push(cb);
  if (!draining) {
    draining = true;
    // let the page transition (~0.8s) finish first
    window.setTimeout(() => idle(drain), 700);
  }
}
function useDeferredMount() {
  const [ready, setReady] = useState(!appMounted);
  useEffect(() => {
    if (ready) return;
    let alive = true;
    enqueue(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [ready]);
  return ready;
}

/** The project's custom art if it has one, else its screenshot / cover art */
export const ProjectArt: React.FC<{
  project: Project;
  aspect: number;
  className?: string;
  title?: boolean;
  /** Override activity (used by the export recorder in the art lab) */
  forceActive?: boolean;
}> = ({ project, aspect, className = "", title, forceActive }) => {
  const Art = ART[project.name];
  const { ref, active } = useArtActivity<HTMLDivElement>();
  const suspended = useContext(ArtSuspendContext);
  const on = forceActive ?? (active && !suspended);
  useArtClock(ref, on && !forceActive);
  const [popped, setPopped] = useState(false);
  const ready = useDeferredMount();
  // Only re-render the (heavy) piece when its activity changes, not on every
  // re-render of this wrapper (e.g. the desktop's suspend context flipping)
  const piece = useMemo(() => (ready && Art ? <Art active={on} aspect={aspect} /> : null), [ready, Art, on, aspect]);
  if (!Art) return <ProjectVisual project={project} aspect={aspect} title={title} className={className} />;
  return (
    <>
      <div
        ref={ref}
        role="button"
        tabIndex={0}
        aria-label={`Enlarge the ${project.name} animation`}
        title="Click to enlarge"
        onClick={() => setPopped(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setPopped(true);
          }
        }}
        className={`relative overflow-hidden cursor-zoom-in ${className}`}
        style={{ aspectRatio: String(aspect) }}
      >
        {piece}
      </div>
      {popped && <ArtPopout project={project} Art={Art} onClose={() => setPopped(false)} />}
    </>
  );
};

/** Start/stop toggle for the project animations (saved in localStorage) */
export const ArtMotionToggle: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const [motion, setMotion] = useArtMotion();
  const playing = motion === "on";
  return (
    <button
      type="button"
      className={`os-btn inline-flex items-center gap-2 ${compact ? "os-art-toggle" : ""}`}
      aria-pressed={playing}
      aria-label={compact ? "Animate project art" : undefined}
      onClick={() => setMotion(playing ? "hover" : "on")}
      title={playing ? "Animations loop while on screen" : "Animations only play while you hover a window"}
    >
      {playing ? (
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden shapeRendering="crispEdges">
          <rect x="1" y="1" width="3" height="8" fill="currentColor" />
          <rect x="6" y="1" width="3" height="8" fill="currentColor" />
        </svg>
      ) : (
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
          <path d="M2 1v8l7-4z" fill="currentColor" />
        </svg>
      )}
      {compact ? (
        <span className="hidden xl:inline">{playing ? "Animations" : "Animate"}</span>
      ) : (
        <>
          {playing ? "Stop animations" : "Start animations"}
          {!playing && <span className="opacity-60 font-normal">(hover only)</span>}
        </>
      )}
    </button>
  );
};

/**
 * The art enlarged in its own MateffyOS window (portal over the page). The
 * piece is designed at 384px wide; here it's zoomed to fit ~90% of the
 * viewport (up to 2.5×) and always animating, stepped by the art clock.
 */
const ArtPopout: React.FC<{ project: Project; Art: React.FC<ArtProps>; onClose: () => void }> = ({
  project,
  Art,
  onClose,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [zoom, setZoom] = useState(2);
  useArtClock(ref, true);

  useEffect(() => {
    const fit = () =>
      setZoom(Math.max(1, Math.min(2.5, (window.innerWidth * 0.9 - 24) / 384, (window.innerHeight * 0.8 - 60) / 192)));
    fit();
    window.addEventListener("resize", fit);
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("keydown", key);
      prev?.focus?.();
    };
  }, [onClose]);

  return createPortal(
    <div
      className="art-popout fixed inset-0 z-[200] flex items-center justify-center bg-[#0e1d5c]/55 p-3"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${project.name} animation, enlarged`}
    >
      <div className="os-root os-window os-active font-mono" onClick={(e) => e.stopPropagation()}>
        <div className="os-titlebar flex items-center gap-2 px-[3px] h-[22px]">
          <span className="os-titlebar-text truncate pl-1">{project.name}</span>
          <button
            ref={closeRef}
            type="button"
            className="os-cap ml-auto"
            onClick={onClose}
            aria-label="Close"
            title="Close"
          >
            <svg width="8" height="7" viewBox="0 0 8 7" aria-hidden shapeRendering="crispEdges">
              <path d="M0 0h2v1h1v1h2V1h1V0h2v1H7v1H6v1H5v1h1v1h1v1h1v1H6V6H5V5H3v1H2v1H0V6h1V5h1V4h1V3H2V2H1V1H0z" fill="currentColor" />
            </svg>
          </button>
        </div>
        <div className="p-[6px]">
          <div className="os-sunken bg-[#1e1433] p-[2px]">
            <div ref={ref} style={{ width: 384, aspectRatio: "2", zoom }} className="relative overflow-hidden">
              <Art active aspect={2} />
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};
