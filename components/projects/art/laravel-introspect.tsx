import React, { useMemo } from "react";
import type { ArtProps } from "./kit";
import "./laravel-introspect.css";

// Laravel Introspect: "query your codebase like a database".
// An X-ray beam sweeps a pixel file tree, rows materialise in a Win98 ListView
// as `Introspect::routes()->whereUsesMiddleware('auth')->get()` runs, the
// matching routes get selected, and (wide layout) the same query sits beside
// it as a JSON tool-call card for an agent, with the result streamed back.
//
// One 9s loop while active. All keyframes are generated per layout (absolute
// seconds -> percentages) so every element shares the same clock; while
// inactive no animation is attached and the art rests on its final frame.

const T = 9; // loop length (s)
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

const RED = "#ff2d20";
const RED_SOFT = "#ff5a4f";
const PINK = "#ff7ae0";
const AMBER = "#ffd36e";
const INK = "#1e1433";

type Frame = [number, string];

/** Builds keyframes from [seconds, css] pairs plus the `.li-run` hook */
function kf(name: string, frames: Frame[]) {
  const steps = frames
    .map(([t, css]) => `${((Math.min(T, Math.max(0, t)) / T) * 100).toFixed(3)}%{${css}}`)
    .join("");
  return `@keyframes ${name}{${steps}}.li-run .${name}{animation:${name} ${T}s linear infinite}`;
}

type Kind = "dir" | "php" | "blade";
const TREE: { depth: number; kind: Kind; label: string; hot?: boolean }[] = [
  { depth: 0, kind: "dir", label: "app/Models/" },
  { depth: 1, kind: "php", label: "User.php" },
  { depth: 1, kind: "php", label: "Post.php" },
  { depth: 0, kind: "dir", label: "routes/" },
  { depth: 1, kind: "php", label: "web.php", hot: true },
  { depth: 1, kind: "php", label: "api.php", hot: true },
  { depth: 0, kind: "dir", label: "resources/views/" },
  { depth: 1, kind: "blade", label: "welcome.blade.php" },
  { depth: 1, kind: "dir", label: "components/" },
];
const WEB = 4;
const API = 5;

const ROUTES: { method: string; uri: string; mw: string[]; src: number }[] = [
  { method: "GET", uri: "/", mw: ["web"], src: WEB },
  { method: "GET", uri: "/dashboard", mw: ["web", "auth"], src: WEB },
  { method: "POST", uri: "/login", mw: ["web", "guest"], src: WEB },
  { method: "GET", uri: "/profile", mw: ["web", "auth"], src: WEB },
  { method: "GET", uri: "/api/health", mw: ["api"], src: API },
  { method: "PUT", uri: "/settings", mw: ["web", "auth"], src: WEB },
  { method: "DELETE", uri: "/posts/{post}", mw: ["web", "auth"], src: WEB },
];
const MATCH = (r: (typeof ROUTES)[number]) => r.mw.includes("auth");
const MATCHES = ROUTES.filter(MATCH).length;

const METHOD_INK: Record<string, string> = {
  GET: "#13803a",
  POST: "#b45309",
  PUT: "#1d4ed8",
  DELETE: "#c8102e",
};

// Header query: [text, colour]
const QUERY: [string, string][] = [
  ["Introspect", RED_SOFT],
  ["::", "#9583ad"],
  ["routes", AMBER],
  ["()->", "#9583ad"],
  ["whereUsesMiddleware", "#7fe3ff"],
  ["(", "#9583ad"],
  ["'auth'", "#b6f58c"],
  [")->", "#9583ad"],
  ["get", AMBER],
  ["();", "#9583ad"],
];
const QUERY_LEN = QUERY.reduce((n, [s]) => n + s.length, 0);

const JSON_LINES: [number, [string, string][]][] = [
  [0, [["{", "#b9a2d4"]]],
  [1, [['"tool"', PINK], [": ", "#b9a2d4"], ['"introspect"', "#b6f58c"], [",", "#b9a2d4"]]],
  [1, [['"query"', PINK], [": {", "#b9a2d4"]]],
  [2, [['"type"', PINK], [": ", "#b9a2d4"], ['"routes"', "#b6f58c"], [",", "#b9a2d4"]]],
  [2, [['"where"', PINK], [": [{", "#b9a2d4"]]],
  [3, [['"middleware"', PINK], [":", "#b9a2d4"]]],
  [4, [['"auth"', "#b6f58c"]]],
  [2, [["}]", "#b9a2d4"]]],
  [1, [["}", "#b9a2d4"]]],
  [0, [["}", "#b9a2d4"]]],
];

/* ── little pixel icons ─────────────────────────────────────────────────── */

const Folder: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`} shapeRendering="crispEdges">
    <rect x={0} y={0} width={4} height={1} fill="#c98f1a" />
    <rect x={0} y={1} width={9} height={6} fill="#c98f1a" />
    <rect x={1} y={2} width={8} height={5} fill={AMBER} />
    <rect x={1} y={2} width={8} height={1} fill="#fff0b8" />
  </g>
);

const File: React.FC<{ x: number; y: number; stripe: string }> = ({ x, y, stripe }) => (
  <g transform={`translate(${x} ${y})`} shapeRendering="crispEdges">
    <path d="M0 0h5l2 2v6H0z" fill="#f4eef8" />
    <path d="M5 0v2h2" fill="#9583ad" />
    <rect x={1} y={3} width={5} height={1} fill={stripe} />
    <rect x={1} y={5} width={4} height={1} fill="#c9b8da" />
  </g>
);

const Robot: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`} shapeRendering="crispEdges">
    <rect x={3} y={0} width={1} height={2} fill="#fffaff" />
    <rect x={0} y={2} width={7} height={5} fill="#fffaff" />
    <rect x={1} y={3} width={2} height={2} fill={INK} />
    <rect x={4} y={3} width={2} height={2} fill={INK} />
    <rect x={2} y={6} width={3} height={1} fill={RED} />
  </g>
);

/** Win98 window chrome: lavender bevel + gradient title bar with controls */
const Chrome: React.FC<{ x: number; y: number; w: number; h: number; title: React.ReactNode; body: string; tx?: number }> = ({
  x,
  y,
  w,
  h,
  title,
  body,
  tx = 0,
}) => (
  <g>
    <g shapeRendering="crispEdges">
      <rect x={x} y={y} width={w} height={h} fill="#e6dcee" />
      <rect x={x} y={y} width={w} height={1} fill="#fffaff" />
      <rect x={x} y={y} width={1} height={h} fill="#fffaff" />
      <rect x={x} y={y + h - 1} width={w} height={1} fill="#0e0820" />
      <rect x={x + w - 1} y={y} width={1} height={h} fill="#0e0820" />
      <rect x={x + 2} y={y + 2} width={w - 4} height={9} fill="url(#li-title)" />
      {[0, 1].map((i) => (
        <g key={i}>
          <rect x={x + w - 11 - i * 8} y={y + 3} width={7} height={7} fill="#e6dcee" />
          <rect x={x + w - 11 - i * 8} y={y + 9} width={7} height={1} fill="#5a4870" />
          <rect x={x + w - 5 - i * 8} y={y + 3} width={1} height={7} fill="#5a4870" />
        </g>
      ))}
      <rect x={x + w - 17} y={y + 7} width={3} height={1} fill={INK} />
      <rect x={x + 2} y={y + 12} width={w - 4} height={h - 14} fill={body} />
    </g>
    <path d={`M${x + w - 9} ${y + 5}l3 3m0 -3l-3 3`} stroke={INK} strokeWidth={1} />
    <text x={x + 5 + tx} y={y + 8.6} fontSize={6.2} fontWeight={700} fill="#fffaff">
      {title}
    </text>
  </g>
);

export const LaravelIntrospectArt: React.FC<ArtProps> = ({ active, aspect }) => {
  const wide = aspect >= 1.9;
  const W = wide ? 384 : 300;
  const H = wide ? 192 : 169;
  const id = wide ? "w" : "n"; // keyframe namespace per layout

  // ── layout ──
  const PT = 24; // panels top
  const PB = H - 20; // panels bottom
  const tree = { x: 4, y: PT, w: 104, h: PB - PT };
  const itemsTop = PT + 13;
  const itemsBottom = PB - 3;
  const lh = (itemsBottom - itemsTop) / TREE.length;
  const itemY = (i: number) => itemsTop + i * lh + lh / 2; // centre line

  const tbl = { x: 112, y: PT, w: wide ? 176 : W - 116, h: PB - PT };
  const headY = PT + 12;
  const rowsTop = headY + 10;
  const rowsBottom = PB - 2;
  const rh = (rowsBottom - rowsTop) / ROUTES.length;
  const rowY = (i: number) => rowsTop + i * rh;
  const colM = tbl.x + 4;
  const colU = tbl.x + 37;
  const colW = tbl.x + (wide ? 104 : 108);
  const checkX = tbl.x + tbl.w - 13;

  const card = { x: 292, y: PT, w: W - 296, h: PB - PT };

  const qx = 14; // query text start
  const cw = 4.2; // query glyph advance (font 7)
  const qWidth = QUERY_LEN * cw;

  // scan timing: beam sweeps the tree 2.4s → 3.6s
  const scanFrom = itemsTop - 4;
  const scanTo = itemsBottom + 4;
  const passAt = (y: number) => 2.4 + (1.2 * (y - scanFrom)) / (scanTo - scanFrom);
  const parkY = itemY(WEB);

  const rowAt = (i: number) => 3.3 + i * 0.22;
  const hlAt = (i: number) => 5.0 + i * 0.1;

  const css = useMemo(() => {
    const out: string[] = [];
    const FADE: Frame[] = [
      [8.5, "opacity:1"],
      [8.9, "opacity:0"],
      [9, "opacity:0"],
    ];
    // typing: cover slides right in steps, revealing the query
    out.push(
      kf(`li-${id}-type`, [
        [0, "transform:translateX(0px)"],
        [1.3, `transform:translateX(0px);animation-timing-function:steps(${QUERY_LEN},end)`],
        [2.3, `transform:translateX(${qWidth}px)`],
        [9, `transform:translateX(${qWidth}px)`],
      ]),
    );
    out.push(kf(`li-${id}-qtext`, [[0, "opacity:1"], ...FADE]));
    // JSON tool call card: pops in first (the agent's request)
    out.push(
      kf(`li-${id}-card`, [
        [0, "opacity:0;transform:translateY(6px) scale(.92)"],
        [0.15, "opacity:0;transform:translateY(6px) scale(.92)"],
        [0.45, "opacity:1;transform:translateY(0) scale(1)"],
        ...FADE,
      ]),
    );
    JSON_LINES.forEach((_, i) => {
      const t = 0.5 + i * 0.07;
      out.push(kf(`li-${id}-j${i}`, [[0, "opacity:0"], [t, "opacity:0"], [t + 0.05, "opacity:1"], ...FADE]));
    });
    // result lines written back into the card
    Array.from({ length: MATCHES + 1 }, (_, i) => i).forEach((i) => {
      const t = 5.6 + i * 0.16;
      out.push(
        kf(`li-${id}-res${i}`, [
          [0, "opacity:0;transform:translateX(-4px)"],
          [t, "opacity:0;transform:translateX(-4px)"],
          [t + 0.15, "opacity:1;transform:translateX(0)"],
          ...FADE,
        ]),
      );
    });
    // the query ⇄ JSON link pulse (wide)
    out.push(
      kf(`li-${id}-link`, [
        [0, "opacity:0"],
        [5.4, "opacity:0"],
        [5.55, "opacity:1"],
        [6.4, "opacity:1"],
        [6.6, "opacity:0"],
        [9, "opacity:0"],
      ]),
    );
    // X-ray beam
    out.push(
      kf(`li-${id}-beam`, [
        [0, `opacity:0;transform:translateY(${scanFrom}px)`],
        [2.3, `opacity:0;transform:translateY(${scanFrom}px)`],
        [2.4, `opacity:1;transform:translateY(${scanFrom}px)`],
        [3.6, `opacity:1;transform:translateY(${scanTo}px)`],
        [3.75, `opacity:0;transform:translateY(${scanTo}px)`],
        [4.6, `opacity:0;transform:translateY(${parkY}px)`],
        [5.0, `opacity:1;transform:translateY(${parkY}px)`],
        [8.5, `opacity:1;transform:translateY(${parkY}px)`],
        [8.9, `opacity:0;transform:translateY(${parkY}px)`],
        [9, `opacity:0;transform:translateY(${scanFrom}px)`],
      ]),
    );
    TREE.forEach((it, i) => {
      const t = passAt(itemY(i));
      out.push(
        kf(`li-${id}-f${i}`, [
          [0, "opacity:0"],
          [t - 0.05, "opacity:0"],
          [t + 0.02, "opacity:.55"],
          [t + 0.4, "opacity:0"],
          [9, "opacity:0"],
        ]),
      );
      if (it.hot)
        out.push(kf(`li-${id}-hot${i}`, [[0, "opacity:0"], [t, "opacity:0"], [t + 0.1, "opacity:1"], ...FADE]));
    });
    // rows: data packets zip from the source file into the table, then the row lands
    ROUTES.forEach((r, i) => {
      const t = rowAt(i);
      const dx = colM - 2 - 100;
      const dy = rowY(i) + rh / 2 - itemY(r.src);
      out.push(
        kf(`li-${id}-pk${i}`, [
          [0, "opacity:0;transform:translate(0px,0px)"],
          [t - 0.3, "opacity:0;transform:translate(0px,0px)"],
          [t - 0.26, "opacity:1;transform:translate(0px,0px)"],
          [t - 0.02, `opacity:1;transform:translate(${dx}px,${dy}px)`],
          [t + 0.04, `opacity:0;transform:translate(${dx}px,${dy}px)`],
          [9, `opacity:0;transform:translate(${dx}px,${dy}px)`],
        ]),
      );
      out.push(
        kf(`li-${id}-r${i}`, [
          [0, "opacity:0;transform:translateX(-8px)"],
          [t, "opacity:0;transform:translateX(-8px)"],
          [t + 0.16, "opacity:1;transform:translateX(0)"],
          ...FADE,
        ]),
      );
      out.push(
        kf(`li-${id}-rf${i}`, [
          [0, "opacity:0"],
          [t + 0.05, "opacity:0"],
          [t + 0.12, "opacity:.9"],
          [t + 0.45, "opacity:0"],
          [9, "opacity:0"],
        ]),
      );
      if (MATCH(r))
        out.push(
          kf(`li-${id}-hl${i}`, [[0, "opacity:0"], [hlAt(i), "opacity:0"], [hlAt(i) + 0.12, "opacity:1"], ...FADE]),
        );
      else out.push(kf(`li-${id}-dim${i}`, [[0, "opacity:1"], [5.0, "opacity:1"], [5.3, "opacity:.34"], [9, "opacity:.34"]]));
    });
    // status bar text states
    out.push(kf(`li-${id}-s0`, [[0, "opacity:1"], [2.3, "opacity:1"], [2.35, "opacity:0"], [8.9, "opacity:0"], [9, "opacity:1"]]));
    out.push(kf(`li-${id}-s1`, [[0, "opacity:0"], [2.3, "opacity:0"], [2.35, "opacity:1"], [5.25, "opacity:1"], [5.3, "opacity:0"], [9, "opacity:0"]]));
    out.push(kf(`li-${id}-s2`, [[0, "opacity:0"], [5.25, "opacity:0"], [5.3, "opacity:1"], ...FADE]));
    // odometer: rolls to the next digit as each row lands
    const roll: Frame[] = [
      [0, "transform:translateY(12px)"],
      [rowAt(0) - 0.12, "transform:translateY(12px)"],
    ];
    ROUTES.forEach((_, i) => {
      roll.push([rowAt(i), `transform:translateY(${-i * 8}px)`]);
      if (i < ROUTES.length - 1) roll.push([rowAt(i + 1) - 0.12, `transform:translateY(${-i * 8}px)`]);
    });
    roll.push([8.9, `transform:translateY(${-(ROUTES.length - 1) * 8}px)`]);
    roll.push([9, "transform:translateY(12px)"]);
    out.push(kf(`li-${id}-count`, roll));
    return out.join("\n");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const c = (name: string) => `li-${id}-${name}`;

  return (
    <div
      className={`li-root absolute inset-0${active ? " li-run" : ""}`}
      role="img"
      aria-label="Laravel Introspect: a query scans the codebase and returns the routes using the auth middleware as table rows, mirrored as a JSON tool call"
    >
      <style>{css}</style>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        fontFamily={MONO}
        style={{ display: "block" }}
      >
        <defs>
          <linearGradient id="li-title" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#b3122a" />
            <stop offset=".55" stopColor={RED} />
            <stop offset="1" stopColor="#d4418e" />
          </linearGradient>
          <linearGradient id="li-beam" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={RED} stopOpacity="0" />
            <stop offset=".5" stopColor={RED} stopOpacity=".5" />
            <stop offset="1" stopColor={RED} stopOpacity="0" />
          </linearGradient>
          <pattern id="li-dots" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="1" height="1" fill="#3a2a5c" />
          </pattern>
          <pattern id="li-scan" width="4" height="2" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="4" height="1" fill="#ffffff" fillOpacity=".035" />
          </pattern>
          <clipPath id={`li-${id}-treeclip`}>
            <rect x={tree.x + 2} y={tree.y + 12} width={tree.w - 4} height={tree.h - 14} />
          </clipPath>
          <clipPath id={`li-${id}-qclip`}>
            <rect x={qx - 2} y={5} width={qWidth + 8} height={14} />
          </clipPath>
          <clipPath id={`li-${id}-tblclip`}>
            <rect x={tbl.x + 2} y={rowsTop} width={tbl.w - 4} height={rowsBottom - rowsTop + 1} />
          </clipPath>
        </defs>

        {/* desktop */}
        <rect width={W} height={H} fill={INK} />
        <rect width={W} height={H} fill="url(#li-dots)" />

        {/* ── query bar ── */}
        <g shapeRendering="crispEdges">
          <rect x={4} y={4} width={W - 8} height={16} fill="#0e0820" />
          <rect x={4} y={4} width={W - 8} height={1} fill="#5a4870" />
          <rect x={4} y={4} width={1} height={16} fill="#5a4870" />
          <rect x={4} y={19} width={W - 8} height={1} fill="#9583ad" />
          <rect x={W - 5} y={4} width={1} height={16} fill="#9583ad" />
        </g>
        <text x={7.5} y={14.6} fontSize={7} fill={PINK} fontWeight={700}>
          ›
        </text>
        <g className={c("qtext")}>
          <text x={qx} y={14.6} fontSize={7} textLength={qWidth} lengthAdjust="spacingAndGlyphs">
            {QUERY.map(([s, col], i) => (
              <tspan key={i} fill={col}>
                {s}
              </tspan>
            ))}
          </text>
        </g>
        <g clipPath={`url(#li-${id}-qclip)`}>
          <g className={c("type")} style={{ transform: `translateX(${qWidth}px)` }}>
            <rect x={qx} y={5} width={qWidth + 8} height={14} fill="#0e0820" />
            <rect className="li-caret" x={qx + 0.5} y={7.5} width={3.6} height={8} fill={AMBER} />
          </g>
        </g>
        {wide && (
          <g>
            <g shapeRendering="crispEdges">
              <rect x={W - 52} y={6} width={45} height={12} fill="#e6dcee" />
              <rect x={W - 52} y={6} width={45} height={1} fill="#fffaff" />
              <rect x={W - 52} y={6} width={1} height={12} fill="#fffaff" />
              <rect x={W - 52} y={17} width={45} height={1} fill="#0e0820" />
              <rect x={W - 8} y={6} width={1} height={12} fill="#0e0820" />
            </g>
            <path d={`M${W - 47} 9l4 3l-4 3z`} fill="#13803a" />
            <text x={W - 40} y={14.4} fontSize={6.3} fontWeight={700} fill={INK}>
              get()
            </text>
          </g>
        )}

        {/* ── codebase tree, X-ray film ── */}
        <Chrome x={tree.x} y={tree.y} w={tree.w} h={tree.h} title={
            <>
              codebase<tspan fill="#ffd7d3" fontWeight={400}> · x-ray</tspan>
            </>
          }
          body="#0b0716" />
        <g clipPath={`url(#li-${id}-treeclip)`}>
          <rect x={tree.x + 2} y={tree.y + 12} width={tree.w - 4} height={tree.h - 14} fill="url(#li-scan)" />
          {/* explorer guide lines */}
          {TREE.map((it, i) => {
            if (it.depth === 0) {
              let last = i;
              for (let j = i + 1; j < TREE.length && TREE[j].depth > 0; j++) last = j;
              if (last === i) return null;
              return (
                <path
                  key={`g${i}`}
                  d={`M${tree.x + 10.5} ${itemY(i) + 4}V${itemY(last)}`}
                  stroke="#4b3a6a"
                  strokeDasharray="1 1"
                />
              );
            }
            return (
              <path key={`g${i}`} d={`M${tree.x + 10.5} ${itemY(i) + 0.5}h6`} stroke="#4b3a6a" strokeDasharray="1 1" />
            );
          })}
          {/* the beam */}
          <g className={c("beam")} style={{ transform: `translateY(${parkY}px)` }}>
            <rect x={tree.x + 2} y={-8} width={tree.w - 4} height={16} fill="url(#li-beam)" />
            <rect x={tree.x + 2} y={-7} width={tree.w - 4} height={1} fill="#ff8a80" opacity={0.7} shapeRendering="crispEdges" />
            <rect x={tree.x + 2} y={6} width={tree.w - 4} height={1} fill="#ff8a80" opacity={0.7} shapeRendering="crispEdges" />
            <path d={`M${tree.x + 2} -3l3 3l-3 3z M${tree.x + tree.w - 2} -3l-3 3l3 3z`} fill="#ffd7d3" />
          </g>
          {TREE.map((it, i) => {
            const x = tree.x + 6 + it.depth * 12;
            const y = itemY(i);
            return (
              <g key={i}>
                <rect
                  className={`li-pk ${c(`f${i}`)}`}
                  x={tree.x + 3}
                  y={y - lh / 2 + 0.5}
                  width={tree.w - 6}
                  height={lh - 1}
                  fill={RED}
                />
                {it.hot && (
                  <g className={c(`hot${i}`)} shapeRendering="crispEdges">
                    <rect x={tree.x + 3} y={y - 4.5} width={2} height={9} fill={RED} />
                    <rect x={tree.x + tree.w - 9} y={y - 1.5} width={3} height={3} fill={RED} />
                  </g>
                )}
                {it.kind === "dir" ? (
                  <Folder x={x} y={y - 3.5} />
                ) : (
                  <File x={x + 1} y={y - 4} stripe={it.kind === "blade" ? RED : "#8892bf"} />
                )}
                <text
                  x={x + 12}
                  y={y + 2.3}
                  fontSize={6.2}
                  fill={it.hot ? "#ffd7d3" : it.depth === 0 ? "#e6dcee" : "#b9a2d4"}
                  fontWeight={it.depth === 0 ? 700 : 400}
                >
                  {it.label}
                </text>
              </g>
            );
          })}
        </g>

        {/* ── routes ListView ── */}
        <Chrome
          x={tbl.x}
          y={tbl.y}
          w={tbl.w}
          h={tbl.h}
          title={
            <>
              routes<tspan fill="#ffd7d3" fontWeight={400}> · {ROUTES.length} rows</tspan>
            </>
          }
          body="#fffaff"
        />
        {/* column headers */}
        {(
          [
            [tbl.x + 2, colU - 3, "METHOD"],
            [colU - 3, colW - 2, "URI"],
            [colW - 2, tbl.x + tbl.w - 2, "MIDDLEWARE"],
          ] as [number, number, string][]
        ).map(([a, b, label]) => (
          <g key={label}>
            <g shapeRendering="crispEdges">
              <rect x={a} y={headY} width={b - a} height={10} fill="#e6dcee" />
              <rect x={a} y={headY} width={b - a} height={1} fill="#fffaff" />
              <rect x={a} y={headY} width={1} height={10} fill="#fffaff" />
              <rect x={b - 1} y={headY} width={1} height={10} fill="#5a4870" />
              <rect x={a} y={headY + 9} width={b - a} height={1} fill="#5a4870" />
            </g>
            <text x={a + 3} y={headY + 7.1} fontSize={5.6} fontWeight={700} fill={INK}>
              {label}
            </text>
          </g>
        ))}
        <g clipPath={`url(#li-${id}-tblclip)`}>
          {ROUTES.map((r, i) => {
            const y = rowY(i);
            const cy = y + rh / 2;
            const m = MATCH(r);
            let chipX = colW + 1;
            return (
              <g key={i} className={c(`r${i}`)}>
                <g className={m ? undefined : c(`dim${i}`)} style={m ? undefined : { opacity: 0.34 }}>
                  <rect x={tbl.x + 2} y={y + rh - 0.5} width={tbl.w - 4} height={0.5} fill="#e4d9ee" />
                  {m && (
                    <g className={c(`hl${i}`)}>
                      <rect x={tbl.x + 2} y={y + 0.5} width={tbl.w - 4} height={rh - 1} fill="#ffe3e0" shapeRendering="crispEdges" />
                      <rect x={tbl.x + 2} y={y + 0.5} width={2} height={rh - 1} fill={RED} shapeRendering="crispEdges" />
                      <path
                        d={`M${checkX} ${cy}l2.2 2.2l4.3 -4.6`}
                        stroke={RED}
                        strokeWidth={1.6}
                        fill="none"
                        strokeLinecap="square"
                      />
                    </g>
                  )}
                  <text x={colM + 2} y={cy + 2.1} fontSize={5.8} fontWeight={700} fill={METHOD_INK[r.method]}>
                    {r.method}
                  </text>
                  <text x={colU} y={cy + 2.1} fontSize={6.2} fill={INK}>
                    {r.uri}
                  </text>
                  {r.mw.map((mw) => {
                    const w = mw.length * 3.6 + 5;
                    const x = chipX;
                    chipX += w + 2.5;
                    const auth = mw === "auth";
                    return (
                      <g key={mw}>
                        <rect
                          x={x}
                          y={cy - 4}
                          width={w}
                          height={8}
                          rx={1}
                          fill={auth ? RED : "#ece3f3"}
                          stroke={auth ? "#b3122a" : "#c9b8da"}
                          strokeWidth={0.6}
                        />
                        <text x={x + 2.5} y={cy + 2} fontSize={6} fill={auth ? "#fffaff" : "#5a4870"} fontWeight={auth ? 700 : 400}>
                          {mw}
                        </text>
                      </g>
                    );
                  })}
                </g>
                {/* landing flash */}
                <rect className={`li-pk ${c(`rf${i}`)}`} x={tbl.x + 2} y={y + 0.5} width={tbl.w - 4} height={rh - 1} fill={AMBER} />
              </g>
            );
          })}
        </g>

        {/* ── data packets (only visible while running) ── */}
        {ROUTES.map((r, i) => (
          <rect
            key={i}
            className={`li-pk ${c(`pk${i}`)}`}
            x={100}
            y={itemY(r.src) - 1}
            width={6}
            height={2}
            fill={MATCH(r) ? RED : AMBER}
            shapeRendering="crispEdges"
          />
        ))}

        {/* ── JSON tool-call card (wide only) ── */}
        {wide && (
          <g className={`li-card ${c("card")}`}>
            <Chrome x={card.x} y={card.y} w={card.w} h={card.h} title="tool_call" tx={9} body="#120a22" />
            <Robot x={card.x + 4} y={card.y + 3} />
            {JSON_LINES.map(([indent, parts], i) => (
              <text key={i} className={c(`j${i}`)} x={card.x + 5 + indent * 3.6} y={card.y + 21 + i * 7.6} fontSize={5.8}>
                {parts.map(([s, col], k) => (
                  <tspan key={k} fill={col}>
                    {s}
                  </tspan>
                ))}
              </text>
            ))}
            <rect x={card.x + 4} y={card.y + 21 + 10 * 7.6 - 4} width={card.w - 8} height={1} fill="#3a2a5c" shapeRendering="crispEdges" />
            {[
              <tspan fill={RED_SOFT} fontWeight={700}>
                ← {MATCHES} routes
              </tspan>,
              ...ROUTES.filter(MATCH).map((r) => (
                <tspan fill="#ffd7a3">
                  <tspan fill="#9583ad">· </tspan>
                  {r.uri}
                </tspan>
              )),
            ].map((content, i) => (
              <text key={i} className={c(`res${i}`)} x={card.x + 5} y={card.y + 21 + 10 * 7.6 + 5 + i * 7.6} fontSize={5.8}>
                {content}
              </text>
            ))}
          </g>
        )}
        {/* link: results → JSON (wide) */}
        {wide && (
          <g className={`li-pk ${c("link")}`}>
            <path d={`M${tbl.x + tbl.w} ${PT + 30.5}h3`} stroke={PINK} />
            <path d={`M${tbl.x + tbl.w + 0.5} ${PT + 28}l2.5 2.5l-2.5 2.5`} stroke={PINK} fill="none" />
          </g>
        )}

        {/* ── status bar ── */}
        <g shapeRendering="crispEdges">
          {(wide
            ? [
                [4, 108],
                [112, 214],
                [218, W - 4],
              ]
            : [
                [4, 108],
                [112, 200],
                [204, W - 4],
              ]
          ).map(([a, b], i) => (
            <g key={i}>
              <rect x={a} y={H - 16} width={b - a} height={13} fill="#e6dcee" />
              <rect x={a} y={H - 16} width={b - a} height={1} fill="#9583ad" />
              <rect x={a} y={H - 16} width={1} height={13} fill="#9583ad" />
              <rect x={a} y={H - 4} width={b - a} height={1} fill="#fffaff" />
              <rect x={b - 1} y={H - 16} width={1} height={13} fill="#fffaff" />
            </g>
          ))}
        </g>
        <g fontSize={6} fill={INK}>
          <text x={8} y={H - 7.4}>
            <tspan fill={RED} fontWeight={700}>
              ◆
            </tspan>{" "}
            introspect
          </text>
          {/* rows counter: an odometer of digits */}
          <svg x={116} y={H - 15} width={6} height={11} overflow="hidden">
            <g className={c("count")} style={{ transform: `translateY(${-(ROUTES.length - 1) * 8}px)` }}>
              {ROUTES.map((_, i) => (
                <text key={i} x={0} y={8.2 + i * 8} fontWeight={700}>
                  {i + 1}
                </text>
              ))}
            </g>
          </svg>
          <text x={123} y={H - 7.4}>
            routes indexed
          </text>
          <g transform={`translate(${wide ? 222 : 208} 0)`}>
            <text className={c("s0")} x={0} y={H - 7.4} opacity={0}>
              ready
            </text>
            <text className={c("s1")} x={0} y={H - 7.4} opacity={0} fill="#7a2fc0">
              scanning…
            </text>
            <text className={c("s2")} x={0} y={H - 7.4}>
              <tspan fill={RED} fontWeight={700}>
                {MATCHES}
              </tspan>
              {wide ? ` of ${ROUTES.length} match ‘auth’` : " match"}
              {!wide && <tspan fill="#7a2fc0"> ⇄ JSON</tspan>}
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
};
