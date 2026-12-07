// Small building blocks shared by the /research and /contact window sets:
// a window in its layout slot (with an optional decorative menu bar and a
// status bar), status-bar fields and external links.
import React from "react";
import { OSWindow } from "./Window";

/**
 * Window chrome inside its layout slot. The slot is the grid cell and keeps
 * the window's place while it is minimized (nothing reflows).
 */
export const SlotWin: React.FC<{
  id: string;
  /** class for the slot (grid placement) */
  slot: string;
  className?: string;
  bodyClassName?: string;
  status?: React.ReactNode;
  menu?: string[];
  children: React.ReactNode;
}> = ({ id, slot, className = "", bodyClassName = "", status, menu, children }) => (
  <div className={`pg-slot ${slot}`}>
    <OSWindow id={id} className={`pg-win ${className}`}>
      {menu && (
        <div className="ao-menubar" aria-hidden="true">
          {menu.map((m) => (
            <span key={m}>
              <u>{m[0]}</u>
              {m.slice(1)}
            </span>
          ))}
        </div>
      )}
      <div className={`flex-1 min-h-0 ${bodyClassName}`}>{children}</div>
      {status && <div className="mt-[2px] flex gap-[2px] text-[11px] text-[#3d2c55]">{status}</div>}
    </OSWindow>
  </div>
);

export const Field: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = "", children }) => (
  <span className={`os-field-thin px-2 py-[3px] truncate ${className}`}>{children}</span>
);

/** External link: new tab, announced to screen readers */
export const Ext: React.FC<{ href: string; className?: string; label?: string; children: React.ReactNode }> = ({
  href,
  className = "",
  label,
  children,
}) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={className} aria-label={label}>
    {children}
    {!label && <span className="sr-only"> (opens in a new tab)</span>}
  </a>
);
