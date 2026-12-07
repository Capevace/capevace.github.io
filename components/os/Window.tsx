// Shared window chrome for the MateffyOS desktop: bevelled frame, title bar
// with icon + minimize/close, drag by the title bar, focus/z-order. Minimized
// windows stay mounted (state such as a mail draft survives) but are hidden
// and inert; on desktop they keep their place so nothing else reflows.
import React, { useCallback, useLayoutEffect, useEffect } from "react";
import { ArtSuspendContext } from "../projects/art";
import { Pix } from "./pix";
import { NO_OFFSET, useWM, useWindowDrag } from "./wm";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export const OSWindow: React.FC<{
  id: string;
  className?: string;
  style?: React.CSSProperties;
  /** keep dragging within the parent (projects area) */
  bounded?: boolean;
  children: React.ReactNode;
}> = ({ id, className = "", style, bounded = false, children }) => {
  const { mgr, order, active, hidden, offsets, settling } = useWM();
  const meta = mgr.meta(id)!;
  const offset = offsets[id] ?? NO_OFFSET;
  const isHidden = hidden.has(id);
  const { winRef, handlers } = useWindowDrag(offset, (o) => mgr.move(id, o), bounded);
  const setRef = useCallback(
    (el: HTMLElement | null) => {
      winRef.current = el;
      mgr.register(id, el);
    },
    [id, mgr, winRef],
  );

  // Hand the animation over to/from React's hidden state
  const wasHidden = React.useRef(isHidden);
  useIsoLayoutEffect(() => {
    if (isHidden === wasHidden.current) return;
    wasHidden.current = isHidden;
    if (isHidden) mgr.afterHide(id);
    else mgr.afterShow(id);
  }, [isHidden, id, mgr]);

  const titleId = `os-win-${id}`;
  return (
    <section
      ref={setRef}
      tabIndex={-1}
      aria-labelledby={titleId}
      data-win={id}
      data-min={isHidden || undefined}
      inert={isHidden}
      onPointerDownCapture={() => mgr.focus(id)}
      onFocusCapture={() => active !== id && mgr.focus(id)}
      className={`os-window os-drag flex flex-col ${active === id ? "os-active" : ""} ${className}`}
      style={
        {
          ...style,
          "--dx": `${offset.dx}px`,
          "--dy": `${offset.dy}px`,
          zIndex: 10 + Math.max(0, order.indexOf(id)),
        } as React.CSSProperties
      }
    >
      <div className="os-titlebar" {...handlers}>
        <Pix name={meta.icon} size={16} />
        <h2 id={titleId} className="os-titlebar-text">
          {meta.title}
        </h2>
        <div className="flex">
          <button
            type="button"
            className="os-cap"
            onClick={() => mgr.minimize(id)}
            aria-label={`Minimize ${meta.short}`}
            title="Minimize"
          >
            <Pix name="min" size={16} />
          </button>
          <button
            type="button"
            className="os-cap ml-[2px]"
            onClick={() => mgr.minimize(id)}
            aria-label={`Close ${meta.short}`}
            title="Close"
          >
            <Pix name="close" size={16} />
          </button>
        </div>
      </div>
      <ArtSuspendContext.Provider value={isHidden || settling}>{children}</ArtSuspendContext.Provider>
    </section>
  );
};
