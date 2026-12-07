import React, { useEffect, useState } from "react";
import type { ArtProps } from "./kit";
import "./laravel-job-progress.css";

// Laravel Job Progress: an homage to the 90s "Copying…" dialog. Job progress
// sheets fly from the queue folder into a cache drum, a cache inspector shows
// the stored JobState, and the UI rows below poll it: ImportCsvJob ticks past
// its #[Cancellable(threshold: 0.75)] point and completes with a result,
// SendNewsletterJob gets cancelled via its Cancel button, GeneratePdfJob is
// already done with a result attached.
//
// Discrete state (percentages, statuses, cursor) is driven by a 100ms tick
// that only runs while `active`; the flying sheets are CSS transform/opacity
// animations, also only while `active`. Inactive = the t=0 still frame.

const TICK = 100; // ms
const CYCLE = 64; // ticks (6.4s)

const C = {
  face: "#e6dcee",
  light: "#fffaff",
  hi: "#f4eef8",
  shadow: "#9583ad",
  dark: "#1e1433",
  ink: "#1e1433",
  soft: "#5a4870",
  proc: "#7a2fc0",
  done: "#1d8a4a",
  gone: "#9a8cab",
  red: "#f53003",
  lcd: "#1e1433",
  lcdInk: "#ffd7a3",
  lcdDim: "#8f78ad",
  pink: "#ff7ae0",
};

const MONO = "'IBM Plex Mono', ui-monospace, Menlo, monospace";

type Status = "processing" | "completed" | "cancelled";
interface Job {
  id: string;
  name: string;
  icon: "csv" | "mail" | "pdf";
  p: number;
  status: Status;
  /** right-hand slot on the bar line */
  slot: "cancel" | "locked" | "pressed" | "exited" | "result";
  result?: string;
}

/** Whole scene as a function of time (seconds) */
function scene(t: number) {
  // ImportCsvJob: 72% → 100% over 3s; uncancellable from 75% on
  const ip = Math.min(1, 0.72 + (t / 3) * 0.28);
  const iDone = t >= 3;
  // SendNewsletterJob: creeping until the user hits Cancel at 2.1s
  const pressAt = 1.9;
  const cancelAt = 2.1;
  const np = 0.31 + Math.min(t, cancelAt) * 0.04;
  const nCancelled = t >= cancelAt;

  const jobs: Job[] = [
    {
      id: "import-8f2",
      name: "ImportCsvJob",
      icon: "csv",
      p: ip,
      status: iDone ? "completed" : "processing",
      slot: iDone ? "result" : ip >= 0.75 ? "locked" : "cancel",
      result: "1,204 rows",
    },
    {
      id: "news-3a1",
      name: "SendNewsletterJob",
      icon: "mail",
      p: np,
      status: nCancelled ? "cancelled" : "processing",
      slot: nCancelled ? "exited" : t >= pressAt ? "pressed" : "cancel",
    },
    {
      id: "pdf-c90",
      name: "GeneratePdfJob",
      icon: "pdf",
      p: 1,
      status: "completed",
      slot: "result",
      result: "Pdf #418",
    },
  ];

  const processing = jobs.filter((j) => j.status === "processing");
  const left = Math.max(
    0,
    ...processing.map((j) => (j.icon === "csv" ? (1 - j.p) * (3 / 0.28) : (1 - j.p) / 0.04)),
  );
  // cursor: hovers the newsletter Cancel button (still frame), glances at the
  // cache inspector, comes back and clicks, then checks the import's result
  const cursor: "on" | "lcd" | "result" =
    t >= 0.3 && t < 1.2 ? "lcd" : t >= 2.6 && t < 5.8 ? "result" : "on";
  return { jobs, processing: processing.length, left: Math.ceil(left), cursor };
}

// ── little pixel-ish glyphs ────────────────────────────────────────────────

const JobIcon: React.FC<{ kind: Job["icon"]; x: number; y: number; dim?: boolean }> = ({ kind, x, y, dim }) => (
  <g transform={`translate(${x} ${y})`} opacity={dim ? 0.55 : 1}>
    {kind === "mail" ? (
      <>
        <rect x={0.5} y={1.5} width={10} height={7} fill={C.light} stroke={C.ink} strokeWidth={1} />
        <path d="M0.5 2 L5.5 5.5 L10.5 2" fill="none" stroke={C.ink} strokeWidth={1} />
        <rect x={8} y={0} width={3} height={3} fill={C.pink} />
      </>
    ) : (
      <>
        <path d="M0.5 0.5 H6.5 L9.5 3.5 V10.5 H0.5 Z" fill={C.light} stroke={C.ink} strokeWidth={1} />
        <path d="M6.5 0.5 V3.5 H9.5" fill="none" stroke={C.ink} strokeWidth={1} />
        {kind === "csv" ? (
          <>
            <rect x={2} y={5} width={6} height={1} fill={C.done} />
            <rect x={2} y={7} width={6} height={1} fill={C.done} />
            <rect x={4.5} y={4} width={1} height={5} fill={C.done} />
          </>
        ) : (
          <rect x={1.5} y={6} width={7} height={3} fill={C.red} />
        )}
      </>
    )}
  </g>
);

const Bevel: React.FC<{ x: number; y: number; w: number; h: number; pressed?: boolean }> = ({ x, y, w, h, pressed }) => {
  const tl = pressed ? C.dark : C.light;
  const br = pressed ? C.light : C.dark;
  const tl2 = pressed ? C.shadow : C.hi;
  const br2 = pressed ? C.hi : C.shadow;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={C.face} />
      <path d={`M${x + 0.5} ${y + h} V${y + 0.5} H${x + w}`} stroke={tl} fill="none" />
      <path d={`M${x} ${y + h - 0.5} H${x + w - 0.5} V${y}`} stroke={br} fill="none" />
      <path d={`M${x + 1.5} ${y + h - 1} V${y + 1.5} H${x + w - 1}`} stroke={tl2} fill="none" />
      <path d={`M${x + 1} ${y + h - 1.5} H${x + w - 1.5} V${y + 1}`} stroke={br2} fill="none" />
    </g>
  );
};

/** sunken field (inverse bevel) */
const Sunken: React.FC<{ x: number; y: number; w: number; h: number; fill: string }> = ({ x, y, w, h, fill }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={fill} />
    <path d={`M${x + 0.5} ${y + h} V${y + 0.5} H${x + w}`} stroke={C.shadow} fill="none" />
    <path d={`M${x + 1.5} ${y + h - 1} V${y + 1.5} H${x + w - 1}`} stroke={C.dark} fill="none" />
    <path d={`M${x} ${y + h - 0.5} H${x + w - 0.5} V${y}`} stroke={C.light} fill="none" />
  </g>
);

const Lock: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M1.5 3.5 V2 a1.5 1.5 0 0 1 3 0 V3.5" fill="none" stroke={C.soft} strokeWidth={1} />
    <rect x={0.5} y={3.5} width={5} height={4} fill={C.soft} />
  </g>
);

// ── the scene ──────────────────────────────────────────────────────────────

export const LaravelJobProgressArt: React.FC<ArtProps> = ({ active, aspect }) => {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!active) {
      setTick(0);
      return;
    }
    const id = window.setInterval(() => setTick((k) => (k + 1) % CYCLE), TICK);
    return () => window.clearInterval(id);
  }, [active]);

  const t = (tick * TICK) / 1000;
  const s = scene(t);

  const compact = aspect < 1.9;
  const W = compact ? 288 : 384;
  const H = compact ? 162 : 192;
  const TB = 14;
  const bandY = TB + 3;
  const bandH = compact ? 40 : 52;
  const listY = bandY + bandH + 3;
  const rowH = compact ? 26 : 31;
  const listH = rowH * 3 + 4;
  const statusY = H - 15;

  // band geometry
  const folderX = 8;
  const drumCx = compact ? 104 : 124;
  const lcdX = drumCx + (compact ? 22 : 26);
  const lcdW = W - lcdX - 6;
  const flyFromX = folderX + 24;
  const flyY = bandY + (compact ? 22 : 29);
  const dx = drumCx - flyFromX;
  const flying = s.processing > 0;
  const fly = active && flying;

  // rows geometry
  const innerX = 8;
  const innerW = W - 16;
  const slotW = compact ? 62 : 70;
  const pctW = 24;
  const barX = innerX + 3;
  const barW = innerW - 6 - slotW - pctW;
  const SEG = compact ? 6 : 7;
  const nSeg = Math.floor((barW - 4) / SEG);

  // cursor target: newsletter Cancel button
  const btnW = 40;
  const btnH = 11;
  const slotX = innerX + innerW - slotW - 3;
  const btnX = slotX + slotW - btnW;
  const rowY = (i: number) => listY + 2 + i * rowH;
  const barY = (i: number) => rowY(i) + (compact ? 13 : 16);
  const cancelCx = btnX + btnW / 2;
  const cancelCy = barY(1) + 4.5;
  const lcdLine = (i: number) => bandY + (compact ? 18.5 : 22) + i * (compact ? 7.4 : 9.2);
  const cursorPos =
    s.cursor === "on"
      ? [btnX + btnW - 6, cancelCy + 1]
      : s.cursor === "lcd"
        ? [lcdX + (compact ? 62 : 80), lcdLine(1) - 3]
        : [slotX + slotW - 3, barY(0) + 6];

  const statusFill = (st: Status) => (st === "completed" ? C.done : st === "cancelled" ? C.gone : C.proc);
  const pollOn = tick % 10 < 2 && active;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={`jp-root absolute inset-0 w-full h-full ${fly ? "jp-run" : ""}`}
      role="img"
      aria-label="Laravel Job Progress: a 90s copy dialog where job progress flies from the queue into the cache, with progress bars for ImportCsvJob, SendNewsletterJob (cancelled) and GeneratePdfJob (completed with result)"
      fontFamily="Tahoma, Verdana, 'Segoe UI', sans-serif"
    >
      <defs>
        <linearGradient id="jp-title" x1="0" x2="1">
          <stop offset="0" stopColor="#2b1055" />
          <stop offset="0.45" stopColor="#7a2fc0" />
          <stop offset="0.8" stopColor="#d4418e" />
          <stop offset="1" stopColor="#f0486c" />
        </linearGradient>
        <linearGradient id="jp-drum" x1="0" x2="1">
          <stop offset="0" stopColor="#3a2266" />
          <stop offset="0.35" stopColor="#8a5ad0" />
          <stop offset="0.55" stopColor="#b98cf0" />
          <stop offset="1" stopColor="#2b1055" />
        </linearGradient>
        <linearGradient id="jp-folder" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff6a3d" />
          <stop offset="1" stopColor="#c42502" />
        </linearGradient>
        <pattern id="jp-hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="3" height="3" fill="#ddd3e6" />
          <rect width="1.2" height="3" fill="#c3b6d2" />
        </pattern>
      </defs>

      {/* dialog face */}
      <rect width={W} height={H} fill={C.face} />

      {/* title bar */}
      <rect x={2} y={2} width={W - 4} height={TB - 1} fill="url(#jp-title)" />
      <g transform="translate(5 4)">
        <rect x={0} y={0} width={9} height={9} fill={C.red} />
        <rect x={2} y={2} width={5} height={1.5} fill={C.light} />
        <rect x={2} y={5} width={3} height={1.5} fill={C.light} />
      </g>
      <text x={18} y={11.5} fontSize={8.5} fontWeight={700} fill={C.light}>
        {flying ? `Processing ${s.processing} job${s.processing > 1 ? "s" : ""}…` : "All jobs finished"}
        {!compact && (
          <tspan fontWeight={400} fill="#f3d9ff">
            {" "}— php artisan queue:work
          </tspan>
        )}
      </text>
      {["?", "×"].map((g, i) => (
        <g key={g}>
          <Bevel x={W - 26 + i * 11} y={4} w={10} h={9} />
          <text x={W - 21 + i * 11} y={11.2} fontSize={g === "?" ? 7.5 : 9} fontWeight={700} textAnchor="middle" fill={C.ink}>
            {g}
          </text>
        </g>
      ))}

      {/* ── band: queue folder → flying sheets → cache drum → inspector ── */}
      <g transform={`translate(${folderX} ${bandY + (compact ? 8 : 14)})`}>
        <path d="M0 3 H9 L11 0 H20 V3 H28 V24 H0 Z" fill="#8c1a00" />
        <rect x={4} y={1} width={16} height={12} fill={C.light} stroke={C.soft} strokeWidth={0.6} transform="rotate(-8 12 7)" />
        <rect x={7} y={2} width={16} height={12} fill={C.light} stroke={C.soft} strokeWidth={0.6} transform="rotate(5 15 8)" />
        <path d="M0 8 H28 L26 24 H2 Z" fill="url(#jp-folder)" />
        <path d="M0.5 8.5 H27.5" stroke="#ffb59a" />
        <text x={14} y={19} fontSize={6} fontWeight={700} textAnchor="middle" fill="#ffe2d6">
          JOBS
        </text>
      </g>
      <text x={folderX + 14} y={bandY + bandH - 1} fontSize={6.5} textAnchor="middle" fill={C.soft}>
        queue
      </text>

      {/* dotted arc trail */}
      <path
        d={`M${flyFromX} ${flyY} Q${flyFromX + dx / 2} ${flyY - 30} ${drumCx - 4} ${flyY}`}
        fill="none"
        stroke={C.shadow}
        strokeDasharray="1 3"
        opacity={0.8}
      />

      {/* flying progress sheets */}
      <g transform={`translate(${flyFromX} ${flyY})`} opacity={flying ? 1 : 0}>
        {[0.22, 0.55, 0.84].map((f, i) => (
          <g
            key={i}
            className="jp-sheet"
            style={
              {
                "--jp-dx": `${dx - 4}px`,
                animationDelay: `${-i * 0.4}s`,
                transform: `translate(${f * (dx - 4)}px, ${-4 * 15 * f * (1 - f)}px) rotate(${(f - 0.5) * 30}deg) scaleX(${i === 1 ? -1 : 1})`,
              } as React.CSSProperties
            }
          >
            <rect x={-4} y={-5} width={8} height={10} fill={C.light} stroke={C.ink} strokeWidth={0.8} />
            <rect x={-2.5} y={-3} width={5} height={1} fill={C.proc} />
            <rect x={-2.5} y={-1} width={3.5} height={1} fill={C.proc} />
            <rect x={-2.5} y={1} width={4.5} height={1} fill={C.shadow} />
          </g>
        ))}
      </g>

      {/* cache drum */}
      <g transform={`translate(${drumCx} ${bandY + (compact ? 6 : 11)})`}>
        <rect x={-14} y={4} width={28} height={compact ? 22 : 26} fill="url(#jp-drum)" />
        <ellipse cx={0} cy={compact ? 26 : 30} rx={14} ry={4} fill="#2b1055" />
        <rect x={-14} y={compact ? 11 : 13} width={28} height={1.2} fill="#2b1055" opacity={0.6} />
        <rect x={-14} y={compact ? 18 : 21} width={28} height={1.2} fill="#2b1055" opacity={0.6} />
        <ellipse cx={0} cy={4} rx={14} ry={4} fill="#d9b8ff" stroke="#2b1055" strokeWidth={0.8} />
        <ellipse cx={0} cy={4} rx={7} ry={1.8} fill="#2b1055" opacity={0.85} />
        <rect className="jp-led" x={7} y={compact ? 21 : 25} width={3} height={2} fill="#7dff9c" opacity={flying ? 1 : 0.35} />
        <text x={-1} y={compact ? 19 : 22} fontSize={5.5} fontWeight={700} textAnchor="middle" fill="#f3e6ff">
          CACHE
        </text>
      </g>
      {!compact && (
        <text x={drumCx} y={bandY + bandH - 1} fontSize={6.5} textAnchor="middle" fill={C.soft}>
          cache
        </text>
      )}

      {/* cache inspector LCD */}
      <Sunken x={lcdX} y={bandY + 2} w={lcdW} h={bandH - 3} fill={C.lcd} />
      <g fontFamily={MONO} fontSize={compact ? 6.2 : 6.8}>
        {t >= 1.9 && t < 3.2 ? (
          <text x={lcdX + 5} y={bandY + 10.5} fill={C.pink}>
            {"> $state->cancel()"}
          </text>
        ) : (
          <text x={lcdX + 5} y={bandY + 10.5} fill={C.lcdDim}>
            cache://job-progress:*
          </text>
        )}
        <circle cx={lcdX + lcdW - 24} cy={bandY + 8.4} r={1.8} fill={pollOn ? "#7dff9c" : "#3d6b4a"} />
        <text x={lcdX + lcdW - 5} y={bandY + 10.5} fill={pollOn ? "#7dff9c" : C.lcdDim} textAnchor="end">
          poll
        </text>
        {s.jobs.map((j, i) => {
          const y = lcdLine(i);
          const ink = j.status === "cancelled" ? C.lcdDim : j.status === "completed" ? "#9ff0b4" : C.lcdInk;
          const mx = lcdX + (compact ? 45 : 50);
          const mw = compact ? 24 : 40;
          return (
            <g key={j.id}>
              <text x={lcdX + 5} y={y} fill={ink}>
                {j.id}
              </text>
              <rect x={mx} y={y - 4.6} width={mw} height={4.4} fill="none" stroke={C.lcdDim} strokeWidth={0.6} />
              <rect x={mx + 1} y={y - 3.6} width={(mw - 2) * j.p} height={2.4} fill={ink} />
              <text x={mx + mw + 5} y={y} fill={ink}>
                {j.p.toFixed(2)}
                <tspan dx={compact ? 3 : 6}>{j.status}</tspan>
              </text>
            </g>
          );
        })}
      </g>

      {/* ── job list (ListView) ── */}
      <Sunken x={innerX - 2} y={listY - 1} w={innerW + 4} h={listH + 1} fill={C.light} />
      {s.jobs.map((j, i) => {
        const y = rowY(i);
        const by = barY(i);
        const fill = statusFill(j.status);
        const lit = Math.round(j.p * nSeg);
        const gone = j.status === "cancelled";
        return (
          <g key={j.id}>
            {i > 0 && <rect x={innerX + 2} y={y - 1} width={innerW - 4} height={1} fill="#efe7f5" />}
            <JobIcon kind={j.icon} x={innerX + 3} y={y + 2} dim={gone} />
            <text x={innerX + 17} y={y + 10} fontSize={8} fontWeight={700} fill={gone ? C.gone : C.ink}>
              {j.name}
            </text>
            {/* status chip */}
            <g transform={`translate(${innerX + innerW - 3} ${y + 2})`}>
              <rect x={-58} y={0} width={58} height={10} fill={fill} opacity={gone ? 0.25 : 0.14} />
              <rect x={-55} y={3} width={4} height={4} fill={fill} />
              <text x={-3} y={7.8} fontSize={6.6} fontWeight={700} textAnchor="end" fill={gone ? C.soft : fill}>
                {j.status}
              </text>
            </g>
            {/* segmented progress bar */}
            <Sunken x={barX} y={by} w={barW} h={9} fill={gone ? "url(#jp-hatch)" : C.light} />
            {Array.from({ length: lit }, (_, k) => (
              <rect key={k} x={barX + 2 + k * SEG} y={by + 2} width={SEG - 1.5} height={5.5} fill={fill} />
            ))}
            <text x={barX + barW + 4} y={by + 7.5} fontSize={7.5} fontWeight={700} fill={gone ? C.gone : C.ink}>
              {Math.floor(j.p * 100)}%
            </text>
            {/* right slot */}
            {(j.slot === "cancel" || j.slot === "pressed" || j.slot === "locked") && (
              <g>
                <Bevel x={btnX} y={by - 1} w={btnW} h={btnH} pressed={j.slot === "pressed"} />
                {j.slot === "locked" ? (
                  <>
                    <Lock x={btnX - 9} y={by} />
                    <text x={btnX + btnW / 2 + 0.6} y={by + 7.6} fontSize={7} textAnchor="middle" fill={C.light}>
                      Cancel
                    </text>
                    <text x={btnX + btnW / 2} y={by + 7} fontSize={7} textAnchor="middle" fill={C.gone}>
                      Cancel
                    </text>
                  </>
                ) : (
                  <text
                    x={btnX + btnW / 2 + (j.slot === "pressed" ? 0.8 : 0)}
                    y={by + 7 + (j.slot === "pressed" ? 0.8 : 0)}
                    fontSize={7}
                    textAnchor="middle"
                    fill={C.ink}
                  >
                    Cancel
                  </text>
                )}
              </g>
            )}
            {j.slot === "exited" && (
              <text x={slotX + slotW} y={by + 7} fontSize={6.3} textAnchor="end" fill={C.soft} fontFamily={MONO}>
                exitIfCancelled()
              </text>
            )}
            {j.slot === "result" && (
              <text x={slotX + slotW} y={by + 7} fontSize={6.8} textAnchor="end" fill={C.done}>
                <tspan fill={C.soft}>result: </tspan>
                <tspan fontWeight={700}>{j.result}</tspan>
              </text>
            )}
          </g>
        );
      })}

      {/* ── status bar ── */}
      <Sunken x={4} y={statusY} w={W * 0.5} h={12} fill={C.face} />
      <text x={9} y={statusY + 8.8} fontSize={7} fill={C.ink}>
        Estimated time left: <tspan fontWeight={700}>{s.left > 0 ? `${s.left} sec` : "done"}</tspan>
      </text>
      <Sunken x={W * 0.5 + 7} y={statusY} w={W * 0.5 - 11} h={12} fill={C.face} />
      <text x={W * 0.5 + 11} y={statusY + 8.6} fontSize={compact ? 6 : 6.6} fill={C.soft} fontFamily={MONO}>
        MyJob::getProgress($id)
      </text>

      {/* mouse pointer */}
      <g className="jp-cursor" style={{ transform: `translate(${cursorPos[0]}px, ${cursorPos[1]}px)` }}>
        <path
          d="M0 0 V11 L2.6 8.4 L4.6 12.8 L6.4 12 L4.4 7.7 H8 Z"
          fill={C.light}
          stroke={C.dark}
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
};
