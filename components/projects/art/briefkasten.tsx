// Briefkasten: webhooks for servers the internet can't reach.
//
// A side-view pixel scene in briefkasten's own look (cream dotted paper, mail
// yellow, airmail stripes, hard black outlines + offset shadows): senders on
// the public side, the yellow mailbox in the middle, a burning firewall, and a
// server in the private (blue) network that pulls its mail over an outgoing
// cable arcing over the wall.
//
// Story while active (one 7.6s loop, WAAPI transform/opacity only):
//   1. a webhook sent straight at the server bounces off the firewall
//   2. three webhooks land in the mailbox while the server is offline (badge 1→3)
//   3. the server reconnects (outbound), each queued webhook gets its VERIFIED
//      check and travels down the cable in order; the server's LEDs light 1-2-3
// Inactive: a still frame of the whole story; all animations cancelled.
import React, { useEffect, useId, useRef } from "react";
import type { ArtProps } from "./kit";
import "./briefkasten.css";

// ── Palette (briefkasten.fabrik.computer) ───────────────────────────────────
const K = "#14120f";
const Y = "#ffcc00";
const YD = "#e0ad00";
const YL = "#ffe27a";
const W = "#fffdf5";
const R = "#ff4d50";
const B = "#5aa9ff";
const G = "#00c98d";

// ── Pixel sprites (procedural, merged into one <path> per colour) ───────────
type Px = string | 0;
type Grid = Px[][];
const make = (w: number, h: number, f: (x: number, y: number) => Px): Grid =>
  Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => f(x, y)));
const fromMap = (rows: string[], pal: Record<string, string>): Grid =>
  rows.map((r) => [...r].map((c) => pal[c] ?? 0));

const shadowOf = (g: Grid): Grid => g.map((r) => r.map((c) => (c ? K : 0)));

const Sprite: React.FC<{ g: Grid; x: number; y: number; s?: number; className?: string }> = ({
  g,
  x,
  y,
  s = 2,
  className,
}) => {
  const d: Record<string, string> = {};
  g.forEach((row, j) => {
    let i = 0;
    while (i < row.length) {
      const c = row[i];
      let n = 1;
      while (i + n < row.length && row[i + n] === c) n++;
      if (c) d[c] = (d[c] ?? "") + `M${x + i * s} ${y + j * s}h${n * s}v${s}h${-n * s}z`;
      i += n;
    }
  });
  return (
    <g className={className} shapeRendering="crispEdges">
      {Object.entries(d).map(([fill, p]) => (
        <path key={fill} fill={fill} d={p} />
      ))}
    </g>
  );
};

/** Inside test → sprite with a 1px black outline */
const outlined = (w: number, h: number, inside: (x: number, y: number) => boolean, fill: (x: number, y: number) => Px) =>
  make(w, h, (x, y) => {
    if (!inside(x, y)) return 0;
    const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    return edge ? K : fill(x, y);
  });

// German mailbox, 30×38 px: arched roof, slot, posthorn, airmail band
const HORN = fromMap(
  [
    "......kkkkk.......kk",
    "....kk.....kk....kkk",
    "...k...kkk...k..kkkk",
    "kkkk..k...k..kkkkkkk",
    "...k..k...k..kkkkkkk",
    "...k...kkk...k..kkkk",
    "....kk.....kk....kkk",
    "......kkkkk.......kk",
  ],
  { k: K },
);
const MAILBOX = outlined(
  30,
  38,
  (x, y) => {
    if (x < 0 || x > 29 || y < 0 || y > 37) return false;
    if (y >= 9) return true;
    const dx = (x + 0.5 - 15) / 15;
    const dy = (y + 0.5 - 9.5) / 9.5;
    return dx * dx + dy * dy <= 1;
  },
  (x, y) => {
    const h = HORN[y - 17]?.[x - 5];
    if (h) return h;
    if (y === 12 && x >= 4 && x <= 25) return YD;
    if ((y === 13 || y === 14) && x >= 5 && x <= 24) return K;
    if (y === 15 && x >= 5 && x <= 24) return YL;
    if (y >= 26 && y <= 30 && x >= 9 && x <= 20) {
      if (y === 26 || y === 30 || x === 9 || x === 20) return K;
      return y === 28 && x >= 11 && x <= 18 ? "#b9ad8f" : W;
    }
    if (y === 28 && x === 24) return K; // keyhole
    if (y === 32) return K;
    if (y >= 33 && y <= 35) {
      const m = (((x - y) % 6) + 6) % 6;
      return m < 2 ? R : m === 2 || m === 5 ? W : B;
    }
    if (y === 36) return YD;
    if (x >= 26) return YD;
    if (x <= 2 || (y <= 3 && x > 6 && x < 22)) return YL;
    return Y;
  },
);
const POST = outlined(
  6,
  18,
  (x, y) => x >= 0 && x < 6 && y >= 0 && y < 18,
  (x, y) => (y === 1 ? "#3d3830" : x >= 4 ? "#4c463c" : x === 1 ? "#8d8474" : "#6b6355"),
);

// Rack server, 22×34 px; LEDs of units 0–2 are drawn as event lamps on top
const SERVER = outlined(
  22,
  34,
  (x, y) => x >= 0 && x < 22 && y >= 0 && y < 33 && !(y === 32 && x > 3 && x < 18),
  (x, y) => {
    if (y <= 3) return y === 3 ? "#1b1e23" : "#3d434c";
    if (y >= 31) return "#1b1e23";
    const u = Math.floor((y - 4) / 7);
    const r = (y - 4) % 7;
    if (r === 6) return "#1b1e23";
    if (r >= 2 && r <= 3 && x >= 3 && x <= 4) return u === 3 ? Y : "#0d4a38";
    if (r >= 2 && r <= 3 && x >= 6 && x <= 7) return u === 3 ? "#5a3f00" : "#253d34";
    if (r >= 1 && r <= 4 && r % 2 === 1 && x >= 11 && x <= 19) return "#4f5763";
    return x === 1 ? "#3a4049" : "#2b2f36";
  },
);

const LOCK = fromMap(
  ["..kkk..", ".k...k.", ".k...k.", "kkkkkkk", "kbbbbbk", "kbbkbbk", "kbbkbbk", "kkkkkkk"],
  { k: K, b: B },
);

// Firewall, 11×38 px: cap stone + brick courses
const WALL = make(11, 50, (x, y) => {
  if (x === 0 || x === 10 || y === 0 || y === 3) return K;
  if (y <= 2) return y === 1 ? "#b3a796" : "#8f8473";
  const c = Math.floor((y - 4) / 3);
  const r = (y - 4) % 3;
  if (r === 2) return "#f1d9b8";
  if ((x + (c % 2 ? 2 : 0)) % 5 === 0) return "#f1d9b8";
  return r === 1 ? "#c4432f" : "#e8604a";
});
const FPAL = { o: "#ff7a1a", y: Y, w: "#fff2a8", r: R };
const FLAME_A = fromMap(
  [
    "...r.......",
    "..ro...r...",
    "..oyo.ror..",
    ".oywyrooyo.",
    ".oywwyyywo.",
    "oyywwwyywyo",
    "oyywwwwwwyo",
  ],
  FPAL,
);
const FLAME_B = fromMap(
  [
    ".......r...",
    "...r..ro...",
    "..ror.oyo..",
    ".oyyoroywo.",
    ".oywyyywwo.",
    "oywwwyywwyo",
    "oyywwwwwwyo",
  ],
  FPAL,
);

// Airmail envelope, 12×8 px
const ENVELOPE = make(12, 8, (x, y) => {
  if (x === 0 || x === 11 || y === 0 || y === 7) return K;
  if (x === 1 || x === 10 || y === 1 || y === 6) {
    const m = (x + y) % 6;
    return m < 2 ? R : m === 2 || m === 5 ? W : B;
  }
  if (y <= 5 && y - 2 === Math.min(x - 2, 9 - x)) return K;
  return W;
});

const Envelope: React.FC<{ check?: boolean; checkAnim?: string }> = ({ check, checkAnim }) => (
  <>
    <rect x={-10} y={-6} width={24} height={16} fill={K} opacity={0.9} />
    <Sprite g={ENVELOPE} x={-12} y={-8} />
    {check && (
      <g transform="translate(11 -8)">
        <g data-bk={checkAnim}>
          <circle r={5.5} fill={G} stroke={K} strokeWidth={1.6} />
          <path d="M-2.6 0 l1.9 2 l3.4 -3.8" fill="none" stroke={K} strokeWidth={1.7} strokeLinecap="square" />
        </g>
      </g>
    )}
  </>
);

// ── Geometry ────────────────────────────────────────────────────────────────
type P = [number, number];
const quad = (a: P, c: P, b: P, t: number): P => [
  (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0],
  (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1],
];
const cubic = (a: P, c1: P, c2: P, b: P, t: number): P => {
  const u = 1 - t;
  return [
    u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0],
    u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1],
  ];
};

const TILES = [
  { y: 30, fill: W, ink: K, label: "GitHub", d: "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.930 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" },
  { y: 72, fill: "#5e6ad2", ink: W, label: "Linear", d: "M2.886 4.18A11.982 11.982 0 0 1 11.99 0C18.624 0 24 5.376 24 12.009c0 3.64-1.62 6.903-4.18 9.105L2.887 4.18ZM1.817 5.626l16.556 16.556c-.524.33-1.075.62-1.65.866L.951 7.277c.247-.575.537-1.126.866-1.65ZM.322 9.163l14.515 14.515c-.71.172-1.443.282-2.195.322L0 11.358a12 12 0 0 1 .322-2.195Zm-.17 4.862 9.823 9.824a12.02 12.020 0 0 1-9.824-9.824Z" },
  { y: 114, fill: "#362d59", ink: W, label: "Sentry", d: "M13.91 2.505c-.873-1.448-2.972-1.448-3.844 0L6.904 7.92a15.478 15.478 0 0 1 8.53 12.811h-2.221A13.301 13.301 0 0 0 5.784 9.814l-2.926 5.06a7.65 7.65 0 0 1 4.435 5.848H2.194a.365.365 0 0 1-.298-.534l1.413-2.402a5.16 5.16 0 0 0-1.614-.913L.296 19.275a2.182 2.182 0 0 0 .812 2.999 2.24 2.24 0 0 0 1.086.288h6.983a9.322 9.322 0 0 0-3.845-8.318l1.11-1.922a11.47 11.47 0 0 1 4.95 10.240h5.915a17.242 17.242 0 0 0-7.885-15.28l2.244-3.845a.37.37 0 0 1 .504-.13c.255.14 9.75 16.708 9.928 16.9a.365.365 0 0 1-.327.543h-2.287c.029.612.029 1.223 0 1.831h2.297a2.206 2.206 0 0 0 1.922-3.31z" },
];
const TX = 12;
const TS = 28;
const out = (i: number): P => [TX + TS + 6, TILES[i].y + TS / 2];

const SLOT: P = [180, 75];
const MB_X = 150;
const MB_Y = 48;
const WALL_X = 242;
const WALL_Y = 60;
const SRV_X = 302;
const SRV_Y = 92;
const CABLE: [P, P, P, P] = [
  [211, 96],
  [226, 8],
  [298, -2],
  [324, 91],
];
const CABLE_D = `M${CABLE[0]} C${CABLE[1]} ${CABLE[2]} ${CABLE[3]}`;
const inPath = (i: number): [P, P, P] => [out(i), [100, [6, 30, 52][i]], SLOT];
const BOUNCE: [P, P, P] = [out(0), [150, -34], [232, 104]];

// ── Timeline (ms) ───────────────────────────────────────────────────────────
const T = 7600;
const IN_AT = [900, 1250, 1600];
const IN_DUR = 650;
const UP_AT = 2500;
const OUT_AT = [2900, 3500, 4100];
const OUT_DUR = 1050;
const ARRIVE = OUT_AT.map((t) => t + 250 + OUT_DUR);

interface Stop {
  at: number;
  x?: number;
  y?: number;
  r?: number;
  s?: number;
  o?: number;
}
const moves = (stops: Stop[]): Keyframe[] => {
  const all = [...stops];
  if (all[0].at > 0) all.unshift({ ...all[0], at: 0, o: 0 }, { ...all[0], at: all[0].at - 1, o: 0 });
  if (all[all.length - 1].at < T) all.push({ ...all[all.length - 1], at: T, o: 0 });
  return all.map((s) => ({
    offset: s.at / T,
    transform: `translate(${s.x ?? 0}px,${s.y ?? 0}px) rotate(${s.r ?? 0}deg) scale(${s.s ?? 1})`,
    opacity: s.o ?? 1,
  }));
};
/** opacity steps: [[ms, opacity], …] */
const fades = (steps: [number, number][], from = 0, ramp = 60): Keyframe[] => {
  const k: Keyframe[] = [{ offset: 0, opacity: from }];
  let cur = from;
  for (const [at, o] of steps) {
    k.push({ offset: at / T, opacity: cur }, { offset: Math.min(T, at + ramp) / T, opacity: o });
    cur = o;
  }
  k.push({ offset: 1, opacity: cur });
  return k;
};
const pop = (at: number): Keyframe[] => [
  { offset: 0, transform: "scale(0)" },
  { offset: at / T, transform: "scale(0)" },
  { offset: (at + 110) / T, transform: "scale(1.35)" },
  { offset: (at + 220) / T, transform: "scale(1)" },
  { offset: 1, transform: "scale(1)" },
];
const along = (f: (t: number) => P, t0: number, dur: number, n = 12, ease = (t: number) => t): Stop[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const [x, y] = f(ease(i / n));
    return { at: t0 + (dur * i) / n, x, y };
  });
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const step = (n: number, ...pairs: [number, number][]) => pairs;

const ANIMS: Record<string, Keyframe[]> = {
  bounce: moves([
    ...along((t) => quad(...BOUNCE, t), 0, 700, 12, (t) => t * (0.6 + 0.4 * t)),
    { at: 760, x: 226, y: 98, r: -25 },
    { at: 900, x: 216, y: 120, r: -70 },
    { at: 1060, x: 210, y: 151, r: -170 },
    { at: 1300, x: 210, y: 151, r: -170 },
    { at: 1420, x: 210, y: 151, r: -170, o: 0 },
  ]),
  bang: [
    { offset: 0, transform: "scale(0)", opacity: 0 },
    { offset: 690 / T, transform: "scale(0)", opacity: 0 },
    { offset: 700 / T, transform: "scale(0.4)", opacity: 1 },
    { offset: 800 / T, transform: "scale(1.3)", opacity: 1 },
    { offset: 1100 / T, transform: "scale(1)", opacity: 1 },
    { offset: 1250 / T, transform: "scale(1)", opacity: 0 },
    { offset: 1, transform: "scale(1)", opacity: 0 },
  ],
  wallTag: [
    { offset: 0, transform: "translate(0px,0px)" },
    { offset: 700 / T, transform: "translate(0px,0px)" },
    { offset: 760 / T, transform: "translate(-3px,0px)" },
    { offset: 820 / T, transform: "translate(3px,0px)" },
    { offset: 880 / T, transform: "translate(-2px,0px)" },
    { offset: 940 / T, transform: "translate(0px,0px)" },
    { offset: 1, transform: "translate(0px,0px)" },
  ],
  ...Object.fromEntries(
    IN_AT.map((t0, i) => [
      `in${i}`,
      moves([
        ...along((t) => quad(...inPath(i), t), t0, IN_DUR, 12, easeInOut),
        { at: t0 + IN_DUR + 90, x: SLOT[0], y: SLOT[1] + 2, s: 0.5, o: 0 },
      ]),
    ]),
  ),
  ...Object.fromEntries(
    OUT_AT.map((t0, i) => [
      `out${i}`,
      moves([
        { at: t0, x: CABLE[0][0] - 6, y: CABLE[0][1] + 4, s: 0.4, o: 0 },
        { at: t0 + 150, x: CABLE[0][0], y: CABLE[0][1], s: 1 },
        { at: t0 + 250, x: CABLE[0][0], y: CABLE[0][1], s: 1 },
        ...along((t) => cubic(...CABLE, t), t0 + 250, OUT_DUR, 16, easeInOut).slice(1),
        { at: ARRIVE[i] + 120, x: CABLE[3][0], y: CABLE[3][1] + 8, s: 0.4, o: 0 },
      ]),
    ]),
  ),
  ...Object.fromEntries(OUT_AT.map((t0, i) => [`chk${i}`, pop(t0 + 170)])),
  // queue counter: which digit shows when
  q1: fades(step(1, [IN_AT[0] + IN_DUR, 1], [IN_AT[1] + IN_DUR, 0], [OUT_AT[1], 1], [OUT_AT[2], 0]), 0, 1),
  q2: fades(step(2, [IN_AT[1] + IN_DUR, 1], [IN_AT[2] + IN_DUR, 0], [OUT_AT[0], 1], [OUT_AT[1], 0]), 0, 1),
  q3: fades(step(3, [IN_AT[2] + IN_DUR, 1], [OUT_AT[0], 0]), 0, 1),
  badge: [
    { offset: 0, transform: "scale(0)" },
    { offset: (IN_AT[0] + IN_DUR) / T, transform: "scale(0)" },
    { offset: (IN_AT[0] + IN_DUR + 110) / T, transform: "scale(1.3)" },
    { offset: (IN_AT[0] + IN_DUR + 220) / T, transform: "scale(1)" },
    { offset: OUT_AT[2] / T, transform: "scale(1)" },
    { offset: (OUT_AT[2] + 120) / T, transform: "scale(0)" },
    { offset: 1, transform: "scale(0)" },
  ],
  cable: fades([[UP_AT, 1], [T - 250, 0.25]], 0.25, 180),
  plug: pop(UP_AT + 120),
  outbound: fades([[UP_AT + 100, 1], [T - 250, 0]], 0, 200),
  reconnect: fades([[200, 1], [UP_AT, 0]], 0, 150),
  ...Object.fromEntries(ARRIVE.map((t, i) => [`led${i}`, fades([[t, 1], [T - 250, 0]], 0, 40)])),
  ok: [
    { offset: 0, opacity: 0, transform: "translate(0px,4px)" },
    { offset: ARRIVE[2] / T, opacity: 0, transform: "translate(0px,4px)" },
    { offset: (ARRIVE[2] + 180) / T, opacity: 1, transform: "translate(0px,0px)" },
    { offset: (T - 250) / T, opacity: 1, transform: "translate(0px,0px)" },
    { offset: 1, opacity: 0, transform: "translate(0px,0px)" },
  ],
  ...Object.fromEntries(
    ARRIVE.map((t, i) => [
      `blip${i}`,
      [
        { offset: 0, opacity: 0, transform: "translate(0px,0px)" },
        { offset: t / T, opacity: 0, transform: "translate(0px,0px)" },
        { offset: (t + 60) / T, opacity: 1, transform: "translate(0px,0px)" },
        { offset: (t + 500) / T, opacity: 0, transform: "translate(0px,-10px)" },
        { offset: 1, opacity: 0, transform: "translate(0px,-10px)" },
      ],
    ]),
  ),
};

// ── Bits ────────────────────────────────────────────────────────────────────
const MONO = "ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace";

const Tag: React.FC<{
  x: number;
  y: number;
  text: string;
  fill: string;
  ink?: string;
  size?: number;
  /** extra room on the left for an icon */
  lead?: number;
}> = ({ x, y, text, fill, ink = K, size = 8, lead = 0 }) => {
  const w = Math.round(text.length * size * 0.62 + 10 + lead);
  const h = size + 7;
  const left = x - w / 2;
  return (
    <g>
      <rect x={left + 2} y={y + 2} width={w} height={h} rx={2} fill={K} />
      <rect x={left} y={y} width={w} height={h} rx={2} fill={fill} stroke={K} strokeWidth={1.5} />
      <text
        x={left + (w + lead) / 2}
        y={y + h / 2 + size * 0.36}
        textAnchor="middle"
        fontFamily={MONO}
        fontSize={size}
        fontWeight={700}
        fill={ink}
      >
        {text}
      </text>
    </g>
  );
};

const Dots: React.FC<{ id: string; color: string }> = ({ id, color }) => (
  <pattern id={id} width={12} height={12} patternUnits="userSpaceOnUse">
    <rect x={5} y={5} width={1.4} height={1.4} fill={color} />
  </pattern>
);

// ── Component ───────────────────────────────────────────────────────────────
export const BriefkastenArt: React.FC<ArtProps> = ({ active, aspect }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const root = svg.current;
    if (!active || !root) return;
    const running: Animation[] = [];
    root.querySelectorAll<SVGElement>("[data-bk]").forEach((el) => {
      const k = ANIMS[el.dataset.bk!];
      if (!k || typeof el.animate !== "function") return;
      running.push(el.animate(k, { duration: T, iterations: Infinity, easing: "linear" }));
    });
    return () => running.forEach((a) => a.cancel());
  }, [active]);

  const tall = aspect < 1.9;
  const vb = tall ? "0 -18 384 216" : "0 0 384 192";
  const paper = `bk-paper-${uid}`;
  const sky = `bk-sky-${uid}`;
  const cableId = `bk-cable-${uid}`;

  return (
    <div
      className={`bk-root${active ? " bk-on" : ""}`}
      role="img"
      aria-label="Briefkasten: webhooks from GitHub, Linear and Sentry fly into a yellow mailbox on the public internet. A webhook sent straight at the private server bounces off the firewall (no inbound port); the server pulls its mail over an outgoing cable over the wall, each webhook verified and delivered in order, kept for 3 days."
    >
      <svg ref={svg} viewBox={vb} preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
        <defs>
          <Dots id={paper} color="#dccb98" />
          <Dots id={sky} color="#a9c8ef" />
          <path id={cableId} d={CABLE_D} />
        </defs>

        {/* backdrop: public paper | private blue */}
        <rect x={-20} y={-20} width={430} height={260} fill="#fbf2d6" />
        <rect x={-20} y={-20} width={430} height={260} fill={`url(#${paper})`} />
        <rect x={WALL_X + 20} y={-20} width={150} height={260} fill="#dcebff" />
        <rect x={WALL_X + 20} y={-20} width={150} height={260} fill={`url(#${sky})`} />
        {/* floor slab */}
        <rect x={-20} y={160} width={WALL_X + 40} height={18} fill="#f1e2b4" />
        <rect x={WALL_X + 20} y={160} width={150} height={18} fill="#c6dcfa" />
        <rect x={-20} y={178} width={430} height={60} fill="#d8c38a" />
        <rect x={WALL_X + 20} y={178} width={150} height={60} fill="#9fbfe9" />
        <rect x={-20} y={159} width={430} height={2} fill={K} />
        <rect x={-20} y={177} width={430} height={2} fill={K} />

        <text x={12} y={172} fontFamily={MONO} fontSize={7} fontWeight={700} fill="#8f7f55">
          POST /webhooks →
        </text>
        <text x={12} y={18} fontFamily={MONO} fontSize={7.5} fontWeight={700} letterSpacing={1.6} fill="#8f7f55">
          PUBLIC INTERNET
        </text>
        <text
          x={376}
          y={18}
          textAnchor="end"
          fontFamily={MONO}
          fontSize={7.5}
          fontWeight={700}
          letterSpacing={1.6}
          fill="#5d86bf"
        >
          PRIVATE NETWORK
        </text>

        {/* flight trails (still) */}
        <g className="bk-still" fill="none" stroke="#bfae80" strokeWidth={1.5} strokeDasharray="3 4">
          {[0, 1, 2].map((i) => {
            const [a, c, b] = inPath(i);
            return <path key={i} d={`M${a} Q${c} ${b}`} />;
          })}
        </g>

        {/* senders */}
        {TILES.map((t) => (
          <g key={t.label}>
            <rect x={TX + 3} y={t.y + 3} width={TS} height={TS} rx={3} fill={K} />
            <rect x={TX} y={t.y} width={TS} height={TS} rx={3} fill={t.fill} stroke={K} strokeWidth={2} />
            <path d={t.d} fill={t.ink} transform={`translate(${TX + 5} ${t.y + 5}) scale(0.75)`} />
          </g>
        ))}

        {/* cable: server → out over the wall → briefkasten */}
        <g data-bk="cable">
          <path d={CABLE_D} fill="none" stroke={K} strokeWidth={5} strokeLinecap="round" />
          <path d={CABLE_D} fill="none" stroke={Y} strokeWidth={2} strokeDasharray="5 4" strokeLinecap="round" />
        </g>
        <text fontFamily={MONO} fontSize={7} fontWeight={700} fill={K} data-bk="outbound">
          <textPath href={`#${cableId}`} startOffset="22%">
            <tspan dy={-6}>◀ outbound only</tspan>
          </textPath>
        </text>
        <text className="bk-actor" fontFamily={MONO} fontSize={7} fontWeight={700} fill="#7d6f52" data-bk="reconnect">
          <textPath href={`#${cableId}`} startOffset="25%">
            <tspan dy={-6}>reconnecting…</tspan>
          </textPath>
        </text>

        {/* mailbox */}
        <Sprite g={shadowOf(POST)} x={177} y={124} />
        <Sprite g={POST} x={174} y={124} />
        <Sprite g={shadowOf(MAILBOX)} x={MB_X + 3} y={MB_Y + 3} />
        <Sprite g={MAILBOX} x={MB_X} y={MB_Y} />
        <g transform={`translate(${CABLE[0][0]} ${CABLE[0][1]})`}>
          <g data-bk="plug">
            <rect x={-3} y={-5} width={7} height={10} fill="#3d3830" stroke={K} strokeWidth={1.5} />
          </g>
        </g>
        <Tag x={180} y={26} text="briefkasten" fill={Y} />

        {/* queue badge */}
        <g transform="translate(207 52)">
          <g className="bk-badge" data-bk="badge">
            <circle r={7.5} fill={R} stroke={K} strokeWidth={1.6} />
            {[1, 2, 3].map((n) => (
              <text
                key={n}
                data-bk={`q${n}`}
                className="bk-actor"
                y={3.4}
                textAnchor="middle"
                fontFamily={MONO}
                fontSize={9.5}
                fontWeight={800}
                fill={W}
              >
                {n}
              </text>
            ))}
          </g>
        </g>

        {/* postmark: kept 3 days */}
        <g transform="translate(104 138) rotate(-14)" fill="none" stroke={R}>
          <circle r={19} strokeWidth={1.6} />
          <circle r={13.2} strokeWidth={0.9} />
          <path id={`bk-pm-${uid}`} d="M-15.4 0 A15.4 15.4 0 1 1 15.4 0 A15.4 15.4 0 1 1 -15.4 0" stroke="none" />
          <text fontFamily={MONO} fontSize={4.2} fontWeight={700} fill={R} stroke="none" letterSpacing={0.25}>
            <textPath href={`#bk-pm-${uid}`} startOffset="4%">
              VERIFIED · STORED · VERIFIED · STORED ·
            </textPath>
          </text>
          <text y={-1.8} textAnchor="middle" fontFamily={MONO} fontSize={5.5} fontWeight={700} fill={R} stroke="none">
            KEPT
          </text>
          <text y={6.4} textAnchor="middle" fontFamily={MONO} fontSize={6.6} fontWeight={800} fill={R} stroke="none">
            3 DAYS
          </text>
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M22 ${-6 + i * 6} q4 -3 8 0 t8 0 t8 0`} strokeWidth={1.4} strokeLinecap="round" />
          ))}
        </g>

        {/* firewall */}
        <Sprite g={shadowOf(WALL)} x={WALL_X + 3} y={WALL_Y + 3} />
        <Sprite g={WALL} x={WALL_X} y={WALL_Y} />
        <Sprite g={FLAME_A} x={WALL_X} y={WALL_Y - 14} className="bk-flame-a" />
        <Sprite g={FLAME_B} x={WALL_X} y={WALL_Y - 14} className="bk-flame-b" />
        <g data-bk="wallTag">
          <Tag x={WALL_X + 11} y={163} text="✕ inbound: none" fill={R} ink={W} size={7.5} />
        </g>

        {/* private side: server */}
        <Sprite g={shadowOf(SERVER)} x={SRV_X + 3} y={SRV_Y + 3} />
        <Sprite g={SERVER} x={SRV_X} y={SRV_Y} />
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            data-bk={`led${i}`}
            x={SRV_X + 6}
            y={SRV_Y + 12 + i * 14}
            width={4}
            height={4}
            fill={G}
            shapeRendering="crispEdges"
          />
        ))}
        <Tag x={338} y={163} text="no public IP" fill="#cfe3ff" size={7.5} lead={11} />
        <Sprite g={LOCK} x={302} y={165} s={1.5} />

        {/* still: bounced envelope at the wall foot, one in flight, one on the cable */}
        <g className="bk-still">
          <g transform="translate(222 152) rotate(-162)">
            <Envelope />
          </g>
          <g transform="translate(226 134)" fill="none" stroke={R} strokeWidth={2} strokeLinecap="square">
            <path d="M-3 -3l6 6M3 -3l-6 6" />
          </g>
          {(() => {
            const [x, y] = quad(...inPath(1), 0.62);
            return (
              <g transform={`translate(${x} ${y})`}>
                <Envelope />
              </g>
            );
          })()}
          {(() => {
            const [x, y] = cubic(...CABLE, 0.8);
            return (
              <g transform={`translate(${x} ${y})`}>
                <Envelope check />
              </g>
            );
          })()}
          <Tag x={350} y={70} text="✓ delivered" fill={G} size={7} />
        </g>

        {/* animated actors (only visible while active) */}
        <g className="bk-actor" data-bk="bounce">
          <Envelope />
        </g>
        <g transform="translate(232 104)">
          <g className="bk-actor" data-bk="bang">
            <path
              d="M0 -11 L3 -4 L10 -6 L5 0 L11 5 L3 4 L1 11 L-2 4 L-9 7 L-5 0 L-11 -5 L-3 -4Z"
              fill={Y}
              stroke={K}
              strokeWidth={1.4}
            />
            <path d="M-3 -3l6 6M3 -3l-6 6" stroke={R} strokeWidth={2} />
          </g>
        </g>
        {IN_AT.map((_, i) => (
          <g key={`in${i}`} className="bk-actor" data-bk={`in${i}`}>
            <Envelope />
          </g>
        ))}
        {OUT_AT.map((_, i) => (
          <g key={`out${i}`} className="bk-actor" data-bk={`out${i}`}>
            <Envelope check checkAnim={`chk${i}`} />
          </g>
        ))}
        {ARRIVE.map((_, i) => (
          <g key={`blip${i}`} className="bk-actor" data-bk={`blip${i}`}>
            <text x={SRV_X + 49} y={SRV_Y + 19 + i * 14} fontFamily={MONO} fontSize={9} fontWeight={800} fill="#007a52">
              ✓{i + 1}
            </text>
          </g>
        ))}
        <g className="bk-actor" data-bk="ok">
          <Tag x={350} y={70} text="✓ delivered" fill={G} size={7} />
        </g>
      </svg>
    </div>
  );
};
