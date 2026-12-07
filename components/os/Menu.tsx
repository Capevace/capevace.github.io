// Win98-style popup menu that opens upward from a taskbar button. Real menu
// semantics: arrow keys / Home / End move, Esc closes and returns focus to
// the button, Tab or a click outside closes it.
import React, { useEffect, useLayoutEffect, useRef } from "react";
import { Pix } from "./pix";
import type { MenuEntry } from "./wm";
import { reducedMotion, zoomOf } from "./anim";

export const Menu: React.FC<{
  id: string;
  anchor: HTMLElement;
  label: string;
  entries: MenuEntry[];
  /** the "MateffyOS" side band of the start menu */
  band?: boolean;
  header?: React.ReactNode;
  className?: string;
  onClose: (refocus: boolean) => void;
}> = ({ id, anchor, label, entries, band, header, className = "", onClose }) => {
  const ref = useRef<HTMLDivElement>(null);

  // Position above the anchor, kept inside the taskbar's width
  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.offsetParent as HTMLElement | null;
    if (!el || !box) return;
    const z = zoomOf(box);
    const a = anchor.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    const left = (a.left - b.left) / z;
    el.style.left = `${Math.max(0, Math.min(left, box.clientWidth - el.offsetWidth))}px`;
    if (!reducedMotion())
      el.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], {
        duration: 120,
        easing: "ease-out",
      });
    const first = el.querySelector<HTMLElement>("[role^=menuitem]");
    first?.focus({ preventScroll: true });
  }, [anchor]);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!ref.current?.contains(t) && !anchor.contains(t)) onClose(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [anchor, onClose]);

  const onKey = (e: React.KeyboardEvent) => {
    const items = [...(ref.current?.querySelectorAll<HTMLElement>("[role^=menuitem]") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    const go = (n: number) => {
      const it = items[(n + items.length) % items.length];
      it?.focus();
      it?.scrollIntoView({ block: "nearest" });
    };
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose(true);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      go(i + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      go(i - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      go(0);
    } else if (e.key === "End") {
      e.preventDefault();
      go(items.length - 1);
    } else if (e.key === "Tab") {
      onClose(false);
    }
  };

  return (
    <div
      ref={ref}
      id={id}
      role="menu"
      aria-label={label}
      onKeyDown={onKey}
      className={`os-window os-menu absolute bottom-[calc(100%+4px)] z-10 flex ${className}`}
    >
      {band && (
        <div className="os-menu-band flex-none w-[30px] flex items-center justify-start py-3" aria-hidden="true">
          <span className="font-['Lazer84',sans-serif] text-[20px] tracking-wider text-[#ffd7a3] [text-shadow:2px_2px_0_#2b1055]">
            Mateffy<span className="text-[#ff9e6d]">OS</span>
          </span>
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        {header}
        <div className="os-menu-list os-scroll py-1">
          {entries.map((e, i) => {
            if (e.kind === "sep") return <div key={i} className="os-sep" role="separator" />;
            if (e.kind === "title")
              return (
                <div key={i} className="os-menu-title" role="presentation">
                  {e.label}
                </div>
              );
            if (e.kind === "check")
              return (
                <button
                  key={i}
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={e.checked}
                  tabIndex={-1}
                  className="os-menu-item"
                  onClick={() => {
                    onClose(false);
                    e.onSelect();
                  }}
                >
                  <span className="os-menu-check" aria-hidden="true">
                    {e.checked && (
                      <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges">
                        <path d="M10 4h1v1h-1zM9 5h2v1h-2zM4 6h1v1h-1zM8 6h3v1h-3zM4 7h2v1h-2zM7 7h3v1h-3zM4 8h5v1h-5zM5 9h3v1h-3zM6 10h1v1h-1z" fill="currentColor" />
                      </svg>
                    )}
                  </span>
                  <span className="flex-1 truncate">{e.label}</span>
                </button>
              );
            const inner = (
              <>
                {e.icon ? <Pix name={e.icon} size={16} /> : <span className="w-4 flex-none" aria-hidden="true" />}
                <span className={`flex-1 truncate ${e.kind === "item" && e.bold ? "font-bold" : ""}`}>{e.label}</span>
                {e.kind === "item" && e.mark && (
                  <span className="os-menu-mark" aria-hidden="true">
                    {e.mark}
                  </span>
                )}
                {e.hint && <span className="os-menu-hint">{e.hint}</span>}
              </>
            );
            if (e.kind === "link")
              return (
                <a
                  key={i}
                  role="menuitem"
                  href={e.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="os-menu-item"
                  tabIndex={-1}
                  onClick={() => onClose(false)}
                >
                  {inner}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              );
            return (
              <button
                key={i}
                type="button"
                role="menuitem"
                tabIndex={-1}
                className="os-menu-item"
                onClick={() => {
                  onClose(false);
                  e.onSelect();
                }}
              >
                {inner}
                {e.mark === "★" && <span className="sr-only"> (window on the desktop)</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
