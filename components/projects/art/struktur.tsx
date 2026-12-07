import React, { useEffect, useRef, useState } from "react";
import type { ArtProps } from "./kit";

// Struktur: a wooden shape-sorter toy factory (the logo *is* a shape sorter).
// invoice.pdf drops into the PARSE hopper → chunk cards ride the belt → the
// LLM press stamps each chunk into a schema-shaped piece → pieces are tossed
// into result.json, where each field is a socket of matching shape. One piece
// comes out the wrong shape, bounces off (✗), lands in the recycle bin and the
// chunk is retried. When all fields are filled, a ✓ VALID stamp lands.
//
// The resting still frame is the finished state (last keyframe == base style),
// so the loop starts and ends seamlessly. Animations only run while `active`;
// when it turns false the current loop finishes, then everything stops.

const T = 7.6; // loop length in seconds

// ── tiny keyframe generator: frames are [seconds, props], props carry over ──
type P = { x?: number; y?: number; r?: number; s?: number; o?: number; e?: string };
type Frame = [number, P];
type State = Required<Omit<P, "e">>;
const pct = (t: number) => `${+((t / T) * 100).toFixed(3)}%`;
const tf = (p: State) => `transform:translate(${p.x}px,${p.y}px) rotate(${p.r}deg) scale(${p.s});opacity:${p.o}`;

function track(name: string, frames: Frame[]): string {
  let cur: State = { x: 0, y: 0, r: 0, s: 1, o: 1 };
  const steps: string[] = [];
  for (const [t, { e, ...p }] of frames) {
    cur = { ...cur, ...p };
    steps.push(`${pct(t)}{${tf(cur)}${e ? `;animation-timing-function:${e}` : ""}}`);
  }
  if (frames[frames.length - 1][0] < T) steps.push(`100%{${tf(cur)}}`);
  return (
    `.st-${name}{${tf(cur)}}` +
    `.st-run .st-${name}{animation:st-${name} ${T}s linear infinite}` +
    `@keyframes st-${name}{${steps.join("")}}`
  );
}

// ── geometry ──
const P0 = { x: 86, y: 141 }; // card emerges from the parser slot
const S = { x: 152, y: 141 }; // under the LLM press
const E = { x: 210, y: 142 }; // end of the belt
const SOCK_X = 256;
const SOCK_Y = [68, 94, 120];
const BIN = { x: 231, y: 166 };
const D = [0.8, 1.6, 3.3, 4.3]; // dispatch: number, vendor (wrong shape), vendor (retry), total
const SOCK_S = 0.8;

const card = (name: string, d: number) =>
  track(name, [
    [0, { ...P0, o: 0 }],
    [d - 0.01, { o: 0 }],
    [d, { o: 1 }],
    [d + 0.6, { ...S }],
    [d + 0.72, { o: 1 }],
    [d + 0.73, { o: 0 }],
    [T, { o: 0 }],
  ]);

const piece = (name: string, d: number, sy: number, wrong = false) => {
  const sock = { x: SOCK_X, y: sy };
  const start: Frame[] = wrong
    ? [[0, { ...S, s: 0.3, o: 0 }]]
    : [
        [0, { ...sock, s: SOCK_S, o: 1 }],
        [0.35, { o: 0, s: 0.5, e: "ease-in" }],
        [0.36, { ...S, s: 0.3, o: 0 }],
      ];
  const ride: Frame[] = [
    [d + 0.71, { o: 0 }],
    [d + 0.72, { o: 1, s: 0.4, e: "ease-out" }],
    [d + 0.82, { s: 1.2 }],
    [d + 0.9, { s: 1, e: "linear" }],
    [d + 1.3, { ...E, e: "ease-out" }],
    [d + 1.47, { x: (E.x + SOCK_X) / 2 + 4, y: sy - 22, r: wrong ? 90 : 120, s: 1.05, e: "ease-in" }],
  ];
  const end: Frame[] = wrong
    ? [
        [d + 1.62, { x: SOCK_X - 2, y: sy - 3, r: 170, s: 0.95, e: "ease-out" }],
        [d + 1.74, { x: SOCK_X - 14, y: sy - 16, r: 120, e: "ease-in" }],
        [d + 2.12, { x: BIN.x, y: BIN.y, r: -40, s: 0.8 }],
        [d + 2.13, { o: 0 }],
        [T, { o: 0 }],
      ]
    : [
        [d + 1.62, { ...sock, r: 360, s: SOCK_S * 1.15, e: "ease-out" }],
        [d + 1.72, { r: 360, s: SOCK_S }],
        [T, {}],
      ];
  return track(name, [...start, ...ride, ...end]);
};

const fadeIn = (name: string, at: number) =>
  track(name, [
    [0, { o: 1 }],
    [0.3, { o: 0 }],
    [at, { o: 0, x: -4, e: "ease-out" }],
    [at + 0.15, { o: 1, x: 0 }],
    [T, {}],
  ]);

const land = [D[0] + 1.62, D[2] + 1.62, D[3] + 1.62];

const CSS =
  // invoice drops into the hopper, a fresh one arrives at the end of the loop
  track("doc", [
    [0, { y: 0, e: "ease-in" }],
    [0.15, { y: -4, e: "ease-in" }],
    [0.9, { y: 64 }],
    [T - 1.15, { y: 64, o: 0 }],
    [T - 1.14, { y: -90, o: 1, e: "cubic-bezier(.3,1.35,.6,1)" }],
    [T - 0.3, { y: 0 }],
  ]) +
  track("hopper", [
    [0, {}],
    [0.7, { x: 0 }],
    [0.78, { x: -1 }],
    [0.86, { x: 1 }],
    [0.94, { x: -1 }],
    [1.02, { x: 1 }],
    [1.1, { x: 0 }],
  ]) +
  track("press", [
    [0, { y: 0 }],
    ...D.flatMap((d): Frame[] => [
      [d + 0.55, { y: 0, e: "ease-in" }],
      [d + 0.68, { y: 9 }],
      [d + 0.78, { y: 9, e: "ease-out" }],
      [d + 0.95, { y: 0 }],
    ]),
    [T, {}],
  ]) +
  card("c0", D[0]) +
  card("c1", D[1]) +
  card("c2", D[2]) +
  card("c3", D[3]) +
  piece("p0", D[0], SOCK_Y[0]) +
  piece("pw", D[1], SOCK_Y[1], true) +
  piece("p1", D[2], SOCK_Y[1]) +
  piece("p2", D[3], SOCK_Y[2]) +
  fadeIn("v0", land[0]) +
  fadeIn("v1", land[1]) +
  fadeIn("v2", land[2]) +
  track("x", [
    [0, { o: 0, s: 0.4 }],
    [D[1] + 1.62, { o: 0, s: 0.4, e: "ease-out" }],
    [D[1] + 1.72, { o: 1, s: 1.25 }],
    [D[1] + 1.8, { s: 1 }],
    [D[1] + 2.5, { o: 1 }],
    [D[1] + 2.7, { o: 0 }],
    [T, {}],
  ]) +
  track("retry", [
    [0, { o: 0, x: -6 }],
    [D[1] + 1.7, { o: 0, x: -6, e: "ease-out" }],
    [D[1] + 1.85, { o: 1, x: 0 }],
    [D[1] + 2.0, { o: 0.35 }],
    [D[1] + 2.12, { o: 1 }],
    [D[1] + 2.27, { o: 0.35 }],
    [D[1] + 2.39, { o: 1 }],
    [D[2] + 0.75, { o: 1 }],
    [D[2] + 0.9, { o: 0 }],
    [T, {}],
  ]) +
  track("beacon", [
    [0, { o: 0 }],
    ...[0, 0.27, 0.54, 0.81].flatMap((k): Frame[] => [
      [D[1] + 1.7 + k, { o: 0 }],
      [D[1] + 1.71 + k, { o: 1 }],
      [D[1] + 1.84 + k, { o: 1 }],
      [D[1] + 1.85 + k, { o: 0 }],
    ]),
    [T, {}],
  ]) +
  track("valid", [
    [0, { o: 1 }],
    [0.3, { o: 0, s: 0.6 }],
    [land[2] + 0.25, { o: 0, s: 1.8, e: "ease-in" }],
    [land[2] + 0.4, { o: 1, s: 0.92, e: "ease-out" }],
    [land[2] + 0.55, { s: 1 }],
    [T, {}],
  ]) +
  // master clock: its iteration event tells us when a loop has finished
  `.st-run .st-clock{animation:st-clock ${T}s linear infinite}@keyframes st-clock{to{opacity:0}}` +
  `.st-run .st-belt{animation:st-belt .45s linear infinite}@keyframes st-belt{to{transform:translateX(8px)}}` +
  `.st-spin,.st-spark{transform-box:fill-box;transform-origin:center}` +
  `.st-run .st-spin{animation:st-spin 1.6s linear infinite}@keyframes st-spin{to{transform:rotate(360deg)}}` +
  `.st-run .st-roll{animation-duration:.9s}` +
  `.st-run .st-spark{animation:st-twinkle .5s ease-in-out infinite alternate}` +
  `@keyframes st-twinkle{from{transform:scale(1) rotate(0)}to{transform:scale(.72) rotate(45deg)}}` +
  `.st-run .st-caret{animation:st-blink 1s steps(1) infinite}@keyframes st-blink{50%{opacity:0}}`;

// ── palette (from struktur.sh: warm cream, wood, toy primaries) ──
const INK = "#35251a";
const CREAM = "#f5eddc";
const WOOD = "#dcaa6c";
const WOOD_HI = "#ecc58f";
const WOOD_LO = "#b07a3e";
const RED = "#e8412f";
const YEL = "#f7c62a";
const BLUE = "#2689e0";
const GREEN = "#2f9b55";
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
const SANS = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";

type Kind = "circle" | "tri" | "square";

/** Toy pieces drawn centred on 0,0 (~14px): fill, dark outline, glossy highlight */
const Shape: React.FC<{ kind: Kind; color: string }> = ({ kind, color }) => {
  const sw = 1.4;
  if (kind === "circle")
    return (
      <g>
        <circle r={7} fill={color} stroke={INK} strokeWidth={sw} />
        <path d="M-3.9 -1.4 A4.2 4.2 0 0 1 0.7 -4.2" fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={1.3} strokeLinecap="round" />
      </g>
    );
  if (kind === "tri")
    return (
      <g>
        <path d="M0 -8 L8 6.5 L-8 6.5Z" fill={color} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        <path d="M-1.3 -3.8 L-4.4 2" stroke="#fff" strokeOpacity={0.6} strokeWidth={1.2} strokeLinecap="round" />
      </g>
    );
  return (
    <g>
      <rect x={-7} y={-7} width={14} height={14} rx={1.8} fill={color} stroke={INK} strokeWidth={sw} />
      <path d="M-4.6 4 V-4.6 H4" fill="none" stroke="#fff" strokeOpacity={0.6} strokeWidth={1.2} strokeLinecap="round" />
    </g>
  );
};

/** Recessed socket for a schema field */
const Socket: React.FC<{ kind: Kind; y: number }> = ({ kind, y }) => {
  const props = { fill: "#e4d5b9", stroke: INK, strokeOpacity: 0.6, strokeWidth: 1, strokeDasharray: "2 1.4" };
  return (
    <g transform={`translate(${SOCK_X} ${y})`}>
      {kind === "circle" && <circle r={6.8} {...props} />}
      {kind === "tri" && <path d="M0 -7.6 L7.8 5.8 L-7.8 5.8Z" strokeLinejoin="round" {...props} />}
      {kind === "square" && <rect x={-6.6} y={-6.6} width={13.2} height={13.2} rx={1.4} {...props} />}
    </g>
  );
};

/** Chunk card (a slice of the parsed text) centred on 0,0 */
const Card: React.FC<{ cls: string; n: number }> = ({ cls, n }) => (
  <g className={cls}>
    <g transform="translate(-8 -9)">
      <path d="M0 0 H12 L16 4 V18 H0Z" fill="#fffdf6" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <path d="M12 0 V4 H16" fill="#e8dcc6" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
      <text x={2.3} y={5.6} fontSize={4.6} fontFamily={MONO} fontWeight={700} fill={INK}>
        §{n}
      </text>
      <rect x={2.5} y={8} width={10} height={1.5} fill={INK} opacity={0.4} />
      <rect x={2.5} y={11} width={11} height={1.5} fill={INK} opacity={0.3} />
      <rect x={2.5} y={14} width={7} height={1.5} fill={INK} opacity={0.3} />
    </g>
  </g>
);

const LABEL =
  "Struktur: an invoice PDF goes into a toy factory where an LLM press stamps text chunks into shapes that slot into a validated JSON result";

export const StrukturArt: React.FC<ArtProps> = ({ active, aspect }) => {
  const [run, setRun] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (active) {
      setRun(true);
      return;
    }
    if (!run) return;
    // finish the current loop (it ends on the still frame), then stop
    const el = root.current;
    if (!el) return;
    const done = (e: AnimationEvent) => {
      if (e.animationName === "st-clock") setRun(false);
    };
    el.addEventListener("animationiteration", done);
    return () => el.removeEventListener("animationiteration", done);
  }, [active, run]);

  return (
    <div
      ref={root}
      role="img"
      aria-label={LABEL}
      className={`absolute inset-0 ${run ? "st-run" : ""}`}
      style={{ background: CREAM }}
    >
      <style>{CSS}</style>
      <svg
        viewBox={aspect < 1.9 ? "13 -7 360 202.5" : "0 0 384 192"}
        preserveAspectRatio="xMidYMid slice"
        width="100%"
        height="100%"
        style={{ display: "block" }}
        aria-hidden="true"
      >
        <defs>
          <pattern id="st-grid" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M8 0H0V8" fill="none" stroke="#e7dac1" strokeWidth={0.6} />
          </pattern>
          <pattern id="st-grain" width="40" height="6" patternUnits="userSpaceOnUse">
            <path d="M0 2.5 C10 1.5 18 3.5 26 2.4 S36 2 40 2.6" fill="none" stroke={WOOD_LO} strokeOpacity={0.35} strokeWidth={0.7} />
          </pattern>
          <clipPath id="st-beltclip">
            <rect x={90} y={150} width={128} height={4} />
          </clipPath>
        </defs>

        <rect x={-8} y={-16} width={400} height={224} fill={CREAM} />
        <rect x={-8} y={-16} width={400} height={224} fill="url(#st-grid)" />
        <rect className="st-clock" width={0} height={0} />

        {/* ── top: logo tile + the CLI command ── */}
        <g transform="translate(24 7)">
          <rect width={17} height={17} rx={3.5} fill={WOOD} stroke={INK} strokeWidth={1.2} />
          <rect x={2.2} y={2.2} width={5.6} height={5.6} rx={1.2} fill={YEL} stroke={INK} strokeWidth={0.7} />
          <path d="M12.1 2.4 L14.9 7.6 H9.3Z" fill={RED} stroke={INK} strokeWidth={0.7} strokeLinejoin="round" />
          <circle cx={5} cy={12.1} r={2.8} fill={BLUE} stroke={INK} strokeWidth={0.7} />
          <rect x={9.4} y={9.4} width={5.4} height={5.4} rx={0.6} fill={YEL} stroke={INK} strokeWidth={0.7} />
        </g>
        <g transform="translate(46 7)">
          <rect width={186} height={17} rx={4} fill={INK} />
          <text x={6} y={11.6} fontSize={7.6} fontFamily={MONO} fill={CREAM} textLength={166} lengthAdjust="spacingAndGlyphs">
            <tspan fill={YEL}>$</tspan> struktur extract <tspan fill="#b8a487">--input</tspan> invoice.pdf
          </text>
          <rect className="st-caret" x={175} y={4.5} width={4} height={8} fill={CREAM} opacity={0.85} />
        </g>

        {/* ── bench ── */}
        <rect x={-2} y={172} width={388} height={30} fill={WOOD} />
        <rect x={-2} y={172} width={388} height={30} fill="url(#st-grain)" />
        <rect x={-2} y={172} width={388} height={2} fill={WOOD_HI} />
        <path d="M-2 171.5 H386" stroke={INK} strokeWidth={1.3} />

        {/* ── LLM press: gantry posts (behind belt) ── */}
        <rect x={127} y={80} width={5} height={92} fill="#8b6a4f" stroke={INK} strokeWidth={1} />
        <rect x={172} y={80} width={5} height={92} fill="#8b6a4f" stroke={INK} strokeWidth={1} />

        {/* ── chunk cards (behind the hopper so they emerge from its slot) ── */}
        <Card cls="st-c0" n={1} />
        <Card cls="st-c1" n={2} />
        <Card cls="st-c2" n={2} />
        <Card cls="st-c3" n={3} />

        {/* stamping head (animated) */}
        <g className="st-press">
          <rect x={149} y={82} width={6} height={34} fill="#c9c0b4" stroke={INK} strokeWidth={1} />
          <rect x={150.4} y={84} width={1.4} height={30} fill="#fff" opacity={0.6} />
          <rect x={137} y={114} width={30} height={10} rx={2} fill={YEL} stroke={INK} strokeWidth={1.3} />
          <rect x={139} y={122} width={26} height={3} rx={1} fill={INK} />
          <path d="M140 116.5 H164" stroke="#fff" strokeOpacity={0.6} strokeWidth={1.1} strokeLinecap="round" />
        </g>

        {/* press body */}
        <g>
          <rect x={121} y={32} width={62} height={52} rx={5} fill={BLUE} stroke={INK} strokeWidth={1.5} />
          <path d="M125 36.5 H178" stroke="#fff" strokeOpacity={0.45} strokeWidth={1.3} strokeLinecap="round" />
          <rect x={129} y={40} width={46} height={27} rx={3} fill="#1b2340" stroke={INK} strokeWidth={1.2} />
          <path d="M131 45H173M131 49H173M131 53H173M131 57H173M131 61H173" stroke="#fff" strokeOpacity={0.05} strokeWidth={1} />
          <path
            className="st-spark"
            d="M152 44.5 C152.8 50.5 154 52.3 160 53.5 C154 54.7 152.8 56.5 152 62.5 C151.2 56.5 150 54.7 144 53.5 C150 52.3 151.2 50.5 152 44.5Z"
            fill={YEL}
          />
          <path
            className="st-spark"
            d="M165 44 C165.3 46.2 165.8 46.7 168 47 C165.8 47.3 165.3 47.8 165 50 C164.7 47.8 164.2 47.3 162 47 C164.2 46.7 164.7 46.2 165 44Z"
            fill="#ffe9a6"
          />
          <path
            d="M138 58 C138.2 59.4 138.6 59.8 140 60 C138.6 60.2 138.2 60.6 138 62 C137.8 60.6 137.4 60.2 136 60 C137.4 59.8 137.8 59.4 138 58Z"
            fill="#ffe9a6"
            opacity={0.8}
          />
          <text x={152} y={78.5} textAnchor="middle" fontSize={9} fontWeight={800} fontFamily={SANS} fill="#fff" letterSpacing={1}>
            LLM
          </text>
          <circle cx={126} cy={79} r={1.3} fill={INK} opacity={0.5} />
          <circle cx={178} cy={79} r={1.3} fill={INK} opacity={0.5} />
          {/* beacon */}
          <path d="M146 32 V28.5 A6 6 0 0 1 158 28.5 V32Z" fill={YEL} stroke={INK} strokeWidth={1.2} />
          <path className="st-beacon" d="M146 32 V28.5 A6 6 0 0 1 158 28.5 V32Z" fill={RED} stroke={INK} strokeWidth={1.2} />
          <path d="M148.5 29 A3.5 3.5 0 0 1 151 25.6" fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={1} strokeLinecap="round" />
        </g>

        {/* retry tag */}
        <g className="st-retry">
          <path
            d="M186 44 H218 a3 3 0 0 1 3 3 V55 a3 3 0 0 1 -3 3 H186 L181 51Z"
            fill={RED}
            stroke={INK}
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
          <text x={201.5} y={53.6} textAnchor="middle" fontSize={7.4} fontWeight={800} fontFamily={SANS} fill="#fff">
            ↻ retry
          </text>
        </g>

        {/* ── invoice.pdf (slides down into the hopper) ── */}
        <g className="st-doc">
          <g transform="translate(37 32) rotate(-4 20 28)">
            <path d="M0 0 H32 L40 8 V56 H0Z" fill="#fffdf7" stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />
            <path d="M32 0 V8 H40" fill="#ece2cf" stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
            <text x={4} y={9.5} fontSize={6.2} fontWeight={800} fontFamily={SANS} fill={INK} textLength={25} lengthAdjust="spacingAndGlyphs">
              INVOICE
            </text>
            <text x={4} y={17} fontSize={4.8} fontFamily={MONO} fill={BLUE} fontWeight={700}>
              #1042
            </text>
            <text x={4} y={23.5} fontSize={4.8} fontFamily={SANS} fill={RED} fontWeight={700}>
              Acme Corp
            </text>
            <rect x={4} y={27} width={24} height={1.5} fill={INK} opacity={0.25} />
            <rect x={4} y={30.5} width={30} height={1.5} fill={INK} opacity={0.25} />
            <rect x={4} y={34} width={20} height={1.5} fill={INK} opacity={0.25} />
            <path d="M4 39 H36" stroke={INK} strokeWidth={0.7} />
            <text x={36} y={46} textAnchor="end" fontSize={6} fontFamily={MONO} fontWeight={800} fill="#a37a06">
              $2,400
            </text>
          </g>
        </g>

        {/* ── PARSE hopper ── */}
        <g className="st-hopper">
          <path d="M23 86 H93 L83 106 H33Z" fill={WOOD} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
          <path d="M23 86 H93 L83 106 H33Z" fill="url(#st-grain)" />
          <path d="M33 88.4 H83" stroke={INK} strokeWidth={2.4} strokeLinecap="round" opacity={0.85} />
          <rect x={25} y={105} width={66} height={67} rx={3} fill={WOOD} stroke={INK} strokeWidth={1.4} />
          <rect x={25} y={105} width={66} height={67} rx={3} fill="url(#st-grain)" />
          <path d="M27.5 108 H88" stroke={WOOD_HI} strokeWidth={1.4} strokeLinecap="round" />
          {/* output slot */}
          <rect x={86} y={130} width={7} height={21} rx={1} fill={INK} />
          {/* cog */}
          <g transform="translate(43 125)">
            <path
              className="st-spin"
              d="M-1.5 -9 h3 l.6 2.6 a6.6 6.6 0 0 1 2 .9 l2.3 -1.4 2.1 2.1 -1.4 2.3 a6.6 6.6 0 0 1 .9 2 l2.6 .6 v3 l-2.6 .6 a6.6 6.6 0 0 1 -.9 2 l1.4 2.3 -2.1 2.1 -2.3 -1.4 a6.6 6.6 0 0 1 -2 .9 l-.6 2.6 h-3 l-.6 -2.6 a6.6 6.6 0 0 1 -2 -.9 l-2.3 1.4 -2.1 -2.1 1.4 -2.3 a6.6 6.6 0 0 1 -.9 -2 l-2.6 -.6 v-3 l2.6 -.6 a6.6 6.6 0 0 1 .9 -2 l-1.4 -2.3 2.1 -2.1 2.3 1.4 a6.6 6.6 0 0 1 2 -.9Z"
              fill={RED}
              stroke={INK}
              strokeWidth={1}
            />
            <circle r={2.4} fill={CREAM} stroke={INK} strokeWidth={1} />
          </g>
          <circle cx={66} cy={118} r={3} fill={GREEN} stroke={INK} strokeWidth={1} />
          <circle cx={75} cy={118} r={3} fill={YEL} stroke={INK} strokeWidth={1} />
          <rect x={60} y={126} width={20} height={4} rx={1} fill={INK} opacity={0.75} />
          <rect x={31} y={146} width={54} height={15} rx={2} fill={CREAM} stroke={INK} strokeWidth={1.2} />
          <text x={58} y={156.6} textAnchor="middle" fontSize={8} fontWeight={800} fontFamily={SANS} fill={INK} letterSpacing={1.2}>
            PARSE
          </text>
          {[
            [29, 109],
            [87, 109],
            [29, 168],
            [87, 168],
          ].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={1} fill={INK} opacity={0.5} />
          ))}
        </g>

        {/* ── conveyor belt ── */}
        <g>
          <rect x={106} y={159} width={4} height={13} fill="#8b6a4f" stroke={INK} strokeWidth={1} />
          <rect x={196} y={159} width={4} height={13} fill="#8b6a4f" stroke={INK} strokeWidth={1} />
          <rect x={88} y={150} width={132} height={11} rx={5.5} fill="#3e2e23" stroke={INK} strokeWidth={1.3} />
          <g clipPath="url(#st-beltclip)">
            <g className="st-belt">
              {Array.from({ length: 18 }, (_, i) => (
                <rect key={i} x={82 + i * 8} y={150.6} width={3} height={2.2} fill="#8a705c" />
              ))}
            </g>
          </g>
          {[94, 118, 142, 166, 190, 214].map((x) => (
            <g key={x} transform={`translate(${x} 156.5)`}>
              <circle r={3.3} fill="#a08670" stroke={INK} strokeWidth={0.8} />
              <path className="st-spin st-roll" d="M-2.6 0H2.6M0 -2.6V2.6" stroke={INK} strokeWidth={0.8} />
            </g>
          ))}
        </g>

        {/* ── recycle bin for rejected pieces ── */}
        <g transform="translate(222 158)">
          <path d="M0 0 H18 L16 14 H2Z" fill="#d7d2cc" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
          <path d="M4.5 3 L5.2 12 M9 3 V12 M13.5 3 L12.8 12" stroke={INK} strokeOpacity={0.35} strokeWidth={0.9} />
          <rect x={-1} y={-1.5} width={20} height={3} rx={1} fill="#efebe6" stroke={INK} strokeWidth={1.1} />
        </g>

        {/* toss trajectory hint */}
        <path d="M214 134 C222 96 232 78 250 70" fill="none" stroke={INK} strokeOpacity={0.28} strokeWidth={1} strokeDasharray="2.5 2.5" strokeLinecap="round" />
        <path d="M214 134 C224 112 236 100 248 96" fill="none" stroke={INK} strokeOpacity={0.2} strokeWidth={1} strokeDasharray="2.5 2.5" strokeLinecap="round" />

        {/* ── result.json window ── */}
        <rect x={247} y={37} width={118} height={130} rx={4} fill={INK} opacity={0.16} />
        <rect x={244} y={34} width={118} height={130} rx={4} fill="#fbf6ec" stroke={INK} strokeWidth={1.4} />
        <path d="M248 34 H358 a4 4 0 0 1 4 4 V47 H244 V38 a4 4 0 0 1 4 -4Z" fill={INK} />
        <circle cx={251} cy={40.6} r={1.9} fill={RED} />
        <circle cx={257} cy={40.6} r={1.9} fill={YEL} />
        <circle cx={263} cy={40.6} r={1.9} fill={BLUE} />
        <text x={355} y={43.2} textAnchor="end" fontSize={7} fontFamily={MONO} fill={CREAM}>
          result.json
        </text>

        {/* sockets + keys (the schema), values fill in as pieces land */}
        <Socket kind="circle" y={SOCK_Y[0]} />
        <Socket kind="tri" y={SOCK_Y[1]} />
        <Socket kind="square" y={SOCK_Y[2]} />
        <g fontFamily={MONO} fontSize={7.4} fill={INK}>
          <text x={249} y={57}>
            {"{"}
          </text>
          <text x={249} y={143}>
            {"}"}
          </text>
          <text x={266} y={SOCK_Y[0] - 1}>&quot;number&quot;:</text>
          <text x={266} y={SOCK_Y[1] - 1}>&quot;vendor&quot;:</text>
          <text x={266} y={SOCK_Y[2] - 1}>&quot;total&quot;:</text>
          <g fontWeight={700}>
            <text className="st-v0" x={272} y={SOCK_Y[0] + 8.5} fill={BLUE}>
              &quot;1042&quot;,
            </text>
            <text className="st-v1" x={272} y={SOCK_Y[1] + 8.5} fill={RED}>
              &quot;Acme Corp&quot;,
            </text>
            <text className="st-v2" x={272} y={SOCK_Y[2] + 8.5} fill="#b07f00">
              2400
            </text>
          </g>
        </g>

        {/* ✗ when the wrong shape bounces off */}
        <g transform={`translate(${SOCK_X + 8} ${SOCK_Y[1] - 12})`}>
          <g className="st-x">
            <circle r={5} fill={RED} stroke={INK} strokeWidth={1.1} />
            <path d="M-2 -2 L2 2 M2 -2 L-2 2" stroke="#fff" strokeWidth={1.5} strokeLinecap="round" />
          </g>
        </g>

        {/* pieces */}
        <g className="st-p0">
          <Shape kind="circle" color={BLUE} />
        </g>
        <g className="st-pw">
          <Shape kind="square" color={RED} />
        </g>
        <g className="st-p1">
          <Shape kind="tri" color={RED} />
        </g>
        <g className="st-p2">
          <Shape kind="square" color={YEL} />
        </g>

        {/* bin front lip (rejected piece falls behind it) */}
        <path d="M223 160.5 L224.8 172 H237.2 L239 160.5" fill="#d7d2cc" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
        <path d="M227.6 163.5 a3 3 0 1 1 5 1.8" fill="none" stroke={GREEN} strokeWidth={1.3} strokeLinecap="round" />
        <path d="M234.2 164.6 l-1.7 1.2 -.4 -2" fill="none" stroke={GREEN} strokeWidth={1.1} strokeLinejoin="round" />

        {/* ✓ VALID stamp */}
        <g transform="translate(322 151) rotate(-7)">
          <g className="st-valid">
            <rect x={-30} y={-9} width={60} height={18} rx={3} fill={GREEN} stroke={INK} strokeWidth={1.3} />
            <rect
              x={-27.5}
              y={-6.5}
              width={55}
              height={13}
              rx={2}
              fill="none"
              stroke="#fff"
              strokeOpacity={0.55}
              strokeWidth={0.8}
              strokeDasharray="2 1.2"
            />
            <path d="M-23 0 l3 3 l5.5 -6" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            <text x={-9} y={3.2} fontSize={8.6} fontWeight={800} fontFamily={SANS} fill="#fff" textLength={33} lengthAdjust="spacingAndGlyphs">
              VALID
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
};
