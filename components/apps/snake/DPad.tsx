// On-screen d-pad for touch devices. Fires on pointerdown so turns feel
// immediate (no click delay).
import React from "react";
import type { Dir } from "./engine";

const ARROW = "M3 0h2v1h1v1h1v1h1v1H0V3h1V2h1V1h1z"; // 8×4 pixel triangle pointing up
const ROT: Record<Dir, number> = { up: 0, right: 90, down: 180, left: 270 };
const CELLS: (Dir | null)[] = [null, "up", null, "left", null, "right", null, "down", null];

export function DPad({ onDir }: { onDir: (d: Dir) => void }) {
  return (
    <div className="sn-pad" aria-label="Direction pad">
      {CELLS.map((d, i) =>
        d ? (
          <button
            key={i}
            type="button"
            aria-label={d}
            onPointerDown={(e) => {
              e.preventDefault();
              onDir(d);
            }}
          >
            <svg viewBox="0 -2 8 8" shapeRendering="crispEdges" style={{ transform: `rotate(${ROT[d]}deg)` }}>
              <path d={ARROW} fill="currentColor" />
            </svg>
          </button>
        ) : (
          <span key={i} />
        ),
      )}
    </div>
  );
}
