// Win98-style "Game  Help" menu bar for Snake.exe.
import React, { useEffect, useRef, useState } from "react";

export type MenuEntry = { label: string; key?: string; onSelect: () => void } | "sep";
export type MenuDef = { label: string; items: MenuEntry[] };

export function MenuBar({ menus }: { menus: MenuDef[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open === null) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(null);
      }
    };
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  return (
    <div className="sn-menubar" role="menubar" ref={ref}>
      {menus.map((m, i) => (
        <div key={m.label}>
          <button
            type="button"
            className="sn-menu-btn"
            aria-haspopup="menu"
            aria-expanded={open === i}
            onClick={() => setOpen(open === i ? null : i)}
            onPointerEnter={() => open !== null && open !== i && setOpen(i)}
          >
            <u>{m.label[0]}</u>
            {m.label.slice(1)}
          </button>
          {open === i && (
            <div className="sn-dropdown" role="menu">
              {m.items.map((it, j) =>
                it === "sep" ? (
                  <div key={j} className="sn-sep" />
                ) : (
                  <button
                    key={it.label}
                    type="button"
                    role="menuitem"
                    className="sn-item"
                    onClick={() => {
                      setOpen(null);
                      it.onSelect();
                    }}
                  >
                    <span>{it.label}</span>
                    {it.key && <kbd>{it.key}</kbd>}
                  </button>
                ),
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
