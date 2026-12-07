import React, { useId } from "react";
import type { ArtProps } from "./kit";
import "./beer-robot.css";

// beer-robot: a UR5e arm on a lab bench at Leuphana University. Someone
// clicks "Mach mir ein Bier auf!" in the controller UI (its own look: dark
// red title bar on pale pink); the arm reaches into the crate, lifts the
// beer out, pushes the crown cap into a bottle opener on the aluminium
// frame, tilts: the cap pops off, foam rises, and the arm hands the bottle
// to a hand reaching in from the left. The controller counts slots
// [1,1,1] → [1,1,0].
//
// One shared 10s CSS timeline. The arm's joint angles come from a tiny
// inverse-kinematics pass over a list of gripper poses (computed once at
// module load, so SSR and client produce identical CSS); straight moves are
// subdivided so the gripper travels in straight lines. Paused (on the
// composed still frame: cap mid-air) whenever the art is inactive.

const MONO = "ui-monospace, 'JetBrains Mono', 'SF Mono', Menlo, Consolas, monospace";
const SANS = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Inter, sans-serif";
const INK = "#2a1414";
const RED = "#8c1d1d"; // controller UI red
const PINK = "#fff1f0";
const GLASS = "#8a4a17";
const GLASS_HI = "#c07a33";
const GLASS_DK = "#5c2f0c";
const GOLD = "#f2c230";
const STEEL = "#e4e7ec";
const STEEL_DK = "#a9b1bd";
const UR = "#4b8fca"; // joint caps
const UR_DK = "#2c5f8f";

export const T = 10; // seconds per loop
const REST_AT = 0.525; // still frame: cap in the air

// ── Geometry ────────────────────────────────────────────────────────────────
const BENCH = 148;
const S = { x: 186, y: 112 }; // shoulder
const L1 = 58; // upper arm
const L2 = 52; // forearm
const L3 = 17; // wrist → palm tip (G)
const E0 = { x: S.x + L1, y: S.y }; // elbow, neutral pose (arm pointing right)
const W0 = { x: E0.x + L2, y: S.y }; // wrist, neutral
const G0 = { x: W0.x + L3, y: S.y }; // grip point, neutral
const GRIP_DX = 7; // bottle centre is 7px past the palm
const CAP_DY = -24.5; // cap centre relative to the grip point (bottle upright)
const SLOTS = [71, 93, 115]; // crate slots (bottle centres)
const OPENER = { x: 140, y: 32 }; // where the cap sits when engaged
const HAND = { x: 79, y: 62 }; // bottle centre / grip height at the hand-over

type Pose = { t: number; x: number; y: number; phi?: number; ease?: boolean };
// gripper poses (x/y = grip point, phi = tool angle; 180 = pointing left)
const POSES: Pose[] = [
  { t: 0, x: 146, y: 70 },
  { t: 0.06, x: 146, y: 70 },
  { t: 0.15, x: 138, y: 123 },
  { t: 0.2, x: SLOTS[2] + GRIP_DX, y: 123 },
  { t: 0.245, x: SLOTS[2] + GRIP_DX, y: 123 },
  { t: 0.31, x: SLOTS[2] + GRIP_DX, y: 64 },
  { t: 0.38, x: OPENER.x + GRIP_DX, y: OPENER.y - CAP_DY + 12 },
  { t: 0.43, x: OPENER.x + GRIP_DX, y: OPENER.y - CAP_DY },
  { t: 0.47, x: OPENER.x + GRIP_DX, y: OPENER.y - CAP_DY },
  { t: 0.5, x: OPENER.x + GRIP_DX, y: OPENER.y - CAP_DY + 1, phi: 166 },
  { t: 0.54, x: OPENER.x + GRIP_DX, y: OPENER.y - CAP_DY + 2, phi: 166 },
  { t: 0.58, x: OPENER.x + GRIP_DX - 4, y: OPENER.y - CAP_DY + 12 },
  { t: 0.65, x: 112, y: 60 },
  { t: 0.71, x: HAND.x + GRIP_DX, y: HAND.y },
  { t: 0.79, x: HAND.x + GRIP_DX, y: HAND.y },
  { t: 0.83, x: 104, y: 64 },
  { t: 0.93, x: 146, y: 70 },
  { t: 1, x: 146, y: 70 },
];
const FINGERS_CLOSE = [0.2, 0.235];
const FINGERS_OPEN = [0.755, 0.785];
const TAKE = 0.765; // the hand has it

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const r2 = (n: number) => Math.round(n * 100) / 100;
const pct = (t: number) => `${r2(t * 100)}%`;
const smooth = (u: number) => u * u * (3 - 2 * u);

/** Joint angles (deg, clockwise) for a grip point + tool angle (elbow up) */
function ik(x: number, y: number, phi: number) {
  const wx = x - L3 * Math.cos(rad(phi));
  const wy = y - L3 * Math.sin(rad(phi));
  const dx = wx - S.x;
  const dy = wy - S.y;
  const d = Math.min(Math.hypot(dx, dy), L1 + L2 - 0.01);
  const a2 = -Math.acos(Math.max(-1, Math.min(1, (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2))));
  const a1 = Math.atan2(dy, dx) - Math.atan2(L2 * Math.sin(a2), L1 + L2 * Math.cos(a2));
  return [deg(a1), deg(a2), phi - deg(a1) - deg(a2)];
}

/** Keep each angle within 180° of the previous value (no spinning) */
const unwrap = (prev: number | undefined, a: number) => {
  if (prev === undefined) return a;
  while (a - prev > 180) a -= 360;
  while (a - prev < -180) a += 360;
  return a;
};

const rot = (o: { x: number; y: number }, a: number) =>
  `translate(${o.x}px,${o.y}px) rotate(${r2(a)}deg) translate(${-o.x}px,${-o.y}px)`;

/** Arm keyframes: every move subdivided so the gripper travels straight */
function armCss() {
  const frames: [number, number[]][] = [];
  let last: number[] = [];
  for (let i = 0; i < POSES.length - 1; i++) {
    const a = POSES[i];
    const b = POSES[i + 1];
    const still = a.x === b.x && a.y === b.y && (a.phi ?? 180) === (b.phi ?? 180);
    const n = still ? 1 : Math.max(2, Math.round((b.t - a.t) * 120));
    for (let k = 0; k < n; k++) {
      const u = smooth(k / n);
      const q = ik(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, (a.phi ?? 180) + ((b.phi ?? 180) - (a.phi ?? 180)) * u);
      last = q.map((v, j) => unwrap(last[j], v));
      frames.push([a.t + ((b.t - a.t) * k) / n, last]);
    }
  }
  const end = POSES[POSES.length - 1];
  frames.push([1, ik(end.x, end.y, end.phi ?? 180).map((v, j) => unwrap(last[j], v))]);
  const pivots = [S, E0, W0];
  return [0, 1, 2]
    .map(
      (j) =>
        `@keyframes br-j${j}{${frames.map(([t, q]) => `${pct(t)}{transform:${rot(pivots[j], q[j])}}`).join("")}}`,
    )
    .join("");
}

/** Opacity on during [a, b) (fractions of the loop), off otherwise */
function show(name: string, ranges: [number, number][]) {
  const stops = [`0%{opacity:${ranges[0][0] === 0 ? 1 : 0}}`];
  for (const [a, b] of ranges) stops.push(`${pct(a)}{opacity:1}`, `${pct(b)}{opacity:0}`);
  return `@keyframes ${name}{${stops.join("")}}`;
}

// Where the cap leaves the bottle (pose at t=0.5, phi 166)
const POP = (() => {
  const p = POSES.find((q) => q.phi === 166)!;
  const a = rad(p.phi! + 180 - 360);
  const vx = -GRIP_DX;
  const vy = CAP_DY;
  return { x: p.x + vx * Math.cos(a) - vy * Math.sin(a), y: p.y + vx * Math.sin(a) + vy * Math.cos(a) };
})();
const CAP_LAND = { x: 30, y: BENCH - 2 };

const CSS = [
  armCss(),
  show("br-crate", [
    [0, 0.235],
    [0.955, 1],
  ]),
  show("br-held", [[0.235, TAKE]]),
  show("br-handbeer", [[TAKE, 0.95]]),
  show("br-capon", [[0, 0.5]]),
  show("br-cap", [[0.5, 0.95]]),
  show("br-boom", [[0.5, 0.575]]),
  show("br-prost", [[0.79, 0.88]]),
  show("br-n3", [
    [0, TAKE],
    [0.955, 1],
  ]),
  show("br-n2", [[TAKE, 0.955]]),
  show("br-act0", [
    [0, 0.04],
    [0.84, 1],
  ]),
  show("br-act1", [[0.04, 0.38]]),
  show("br-act2", [[0.38, 0.6]]),
  show("br-act3", [[0.6, 0.84]]),
  show("br-st0", [[0, 0.04]]),
  show("br-st1", [[0.04, 0.79]]),
  show("br-st2", [[0.79, 1]]),
  show("br-log3", [[0.045, 0.955]]),
  show("br-log4", [[0.5, 0.955]]),
  show("br-log5", [[TAKE, 0.955]]),
  show("br-slot2", [
    [0, TAKE],
    [0.955, 1],
  ]),
  show("br-press", [[0.035, 0.07]]),
  `@keyframes br-fa{0%,${pct(FINGERS_CLOSE[0])}{transform:${rot({ x: G0.x, y: G0.y - 6 }, -24)}}` +
    `${pct(FINGERS_CLOSE[1])},${pct(FINGERS_OPEN[0])}{transform:${rot({ x: G0.x, y: G0.y - 6 }, 0)}}` +
    `${pct(FINGERS_OPEN[1])},100%{transform:${rot({ x: G0.x, y: G0.y - 6 }, -24)}}}`,
  `@keyframes br-fb{0%,${pct(FINGERS_CLOSE[0])}{transform:${rot({ x: G0.x, y: G0.y + 6 }, 24)}}` +
    `${pct(FINGERS_CLOSE[1])},${pct(FINGERS_OPEN[0])}{transform:${rot({ x: G0.x, y: G0.y + 6 }, 0)}}` +
    `${pct(FINGERS_OPEN[1])},100%{transform:${rot({ x: G0.x, y: G0.y + 6 }, 24)}}}`,
  `@keyframes br-hand{0%,62%{transform:translate(-110px,6px)}71%{transform:translate(0,0)}${pct(0.795)}{transform:translate(0,0)}` +
    `${pct(0.83)}{transform:translate(-6px,-2px)}90%,100%{transform:translate(-120px,4px)}}`,
  // cap: flies up and left in an arc, spinning, lands on the bench, bounces
  (() => {
    const fr: string[] = [];
    const n = 14;
    const t0 = 0.5;
    const t1 = 0.62;
    const dx = CAP_LAND.x - POP.x;
    const dy = CAP_LAND.y - POP.y;
    for (let k = 0; k <= n; k++) {
      const u = k / n;
      const x = dx * u;
      const y = dy * u - 70 * 4 * u * (1 - u);
      fr.push(`${pct(t0 + (t1 - t0) * u)}{transform:translate(${r2(x)}px,${r2(y)}px) rotate(${r2(-720 * u)}deg)}`);
    }
    return (
      `@keyframes br-capfly{0%,${pct(t0)}{transform:translate(0,0) rotate(0)}${fr.join("")}` +
      `${pct(0.645)}{transform:translate(${r2(dx + 5)}px,${r2(dy - 7)}px) rotate(-760deg)}` +
      `${pct(0.67)},100%{transform:translate(${r2(dx + 9)}px,${r2(dy)}px) rotate(-810deg)}}`
    );
  })(),
].join("");

// ── Pieces ──────────────────────────────────────────────────────────────────

/** Beer bottle standing on (cx, by). `open`: no cap, foam crown */
const Bottle: React.FC<{ cx: number; by: number; cap?: boolean; foam?: boolean | string }> = ({
  cx,
  by,
  cap = true,
  foam = false,
}) => (
  <g>
    <path
      d={`M${cx - 6} ${by} V${by - 29} Q${cx - 6} ${by - 33} ${cx - 2.6} ${by - 37} V${by - 46.5} H${cx + 2.6} V${by - 37} Q${cx + 6} ${by - 33} ${cx + 6} ${by - 29} V${by} Z`}
      fill={GLASS}
      stroke={INK}
      strokeWidth={1}
      strokeLinejoin="round"
    />
    <rect x={cx - 4} y={by - 28} width={1.6} height={26} fill={GLASS_HI} />
    <rect x={cx - 1.3} y={by - 44} width={1} height={6} fill={GLASS_HI} />
    <rect x={cx + 3.4} y={by - 28} width={1.6} height={26} fill={GLASS_DK} opacity={0.6} />
    {/* label + neck foil */}
    <rect x={cx - 6} y={by - 22} width={12} height={10} fill="#f6ead0" stroke={INK} strokeWidth={0.8} />
    <rect x={cx - 6} y={by - 19.5} width={12} height={2.4} fill={RED} />
    <rect x={cx - 2.6} y={by - 41} width={5.2} height={3} fill={RED} opacity={0.85} />
    <rect x={cx - 3.1} y={by - 47.5} width={6.2} height={1.6} fill={GLASS_DK} stroke={INK} strokeWidth={0.5} />
    {cap && <Cap cx={cx} cy={by - 49.5} />}
    {foam && (
      <g className={typeof foam === "string" ? foam : undefined}>
        <path
          d={`M${cx - 3.5} ${by - 47} q-1.5 -3 1 -4 q0.5 -3.4 3.4 -2.2 q2.6 -1.6 3.4 1.6 q2.2 1.4 0 4.6 z`}
          fill="#fffdf6"
          stroke={INK}
          strokeWidth={0.7}
        />
        <path d={`M${cx + 2.6} ${by - 47.5} q1 2.5 0.4 5.5 q-0.8 0.8 -1.2 -0.4 z`} fill="#fffdf6" stroke={INK} strokeWidth={0.5} />
        <circle cx={cx - 5} cy={by - 53} r={0.9} fill="#fffdf6" stroke={INK} strokeWidth={0.4} />
        <circle cx={cx + 4.6} cy={by - 55} r={0.7} fill="#fffdf6" stroke={INK} strokeWidth={0.4} />
      </g>
    )}
  </g>
);

const Cap: React.FC<{ cx: number; cy: number }> = ({ cx, cy }) => (
  <g>
    <rect x={cx - 3.6} y={cy - 1.7} width={7.2} height={3.4} rx={0.6} fill={GOLD} stroke={INK} strokeWidth={0.7} />
    <path d={`M${cx - 2.2} ${cy + 1.7} v-1.4 M${cx} ${cy + 1.7} v-1.4 M${cx + 2.2} ${cy + 1.7} v-1.4`} stroke="#b0860c" strokeWidth={0.6} />
  </g>
);

/** Pixel mouse cursor, tip at (0,0) */
const Cursor: React.FC = () => (
  <path
    d="M0 0v11h1v-1h1v-1h1v2h1v2h2v-2h-1v-2h-1v-1h3v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1z"
    fill="#fff"
    stroke={INK}
    strokeWidth={0.8}
    shapeRendering="crispEdges"
  />
);

/** Pixel beer mug icon for the big button */
const Mug: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`} shapeRendering="crispEdges">
    <rect x={0} y={3} width={8} height={9} fill={GOLD} stroke="#fff" strokeWidth={0.8} />
    <rect x={8.4} y={5} width={2.6} height={5} fill="none" stroke="#fff" strokeWidth={1.2} />
    <rect x={-0.6} y={0.4} width={9.2} height={3.4} fill="#fff" />
    <rect x={1.6} y={5} width={1.2} height={5} fill="#ffe27a" />
  </g>
);

export const BeerRobotArt: React.FC<ArtProps> = ({ active, aspect }) => {
  const tall = aspect < 1.9; // 16:9 explorer pane: a bit more room top & bottom
  const vb = tall ? "0 -12 384 216" : "0 0 384 192";
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (n: string) => `br-${n}-${uid}`;
  const crate = { x: 58, w: 70, y: 126 };
  const px = 238; // controller panel
  const pw = 140;

  return (
    <svg
      // remount when going inactive so the paused art rests on the composed
      // still frame again (activation resumes from that same frame: seamless)
      key={active ? "on" : "off"}
      viewBox={vb}
      preserveAspectRatio="xMidYMid slice"
      className={`br-root absolute inset-0 w-full h-full block${active ? " br-on" : ""}`}
      style={{ "--br-t": `${T}s`, "--br-d": `${-REST_AT * T}s` } as React.CSSProperties}
      role="img"
      aria-label="beer-robot: a UR5e robot arm takes a beer bottle out of a crate, pops the cap off on a bottle opener and hands the foaming beer to a waiting hand, while the Universal Bieröffner controller UI counts down the beers left in the crate"
    >
      <style>{CSS}</style>
      <defs>
        <pattern id={id("dots")} width={8} height={8} patternUnits="userSpaceOnUse">
          <rect x={3.5} y={3.5} width={1} height={1} fill="#f1cfcb" />
        </pattern>
        <pattern id={id("wood")} width={24} height={6} patternUnits="userSpaceOnUse">
          <rect width={24} height={6} fill="#d9a46a" />
          <rect y={2} width={14} height={0.8} fill="#c88f55" />
          <rect x={10} y={4.4} width={12} height={0.8} fill="#c88f55" />
        </pattern>
        <pattern id={id("tile")} width={12} height={12} patternUnits="userSpaceOnUse">
          <rect width={12} height={12} fill="#f6dedb" />
          <rect width={12} height={0.8} fill="#ecc6c1" />
          <rect width={0.8} height={12} fill="#ecc6c1" />
        </pattern>
      </defs>

      {/* lab wall */}
      <rect x={-10} y={-20} width={410} height={240} fill={PINK} />
      <rect x={-10} y={-20} width={410} height={240} fill={`url(#${id("dots")})`} />
      <rect x={-10} y={BENCH + 8} width={410} height={80} fill={`url(#${id("tile")})`} />

      {/* headline chip */}
      <g>
        <rect x={9} y={9} width={88} height={15} fill={INK} />
        <rect x={7} y={7} width={88} height={15} fill="#fff" stroke={INK} strokeWidth={1.2} />
        <text x={51} y={17.8} fontFamily={MONO} fontSize={7.4} fontWeight={700} fill={RED} textAnchor="middle">
          UR5e · Bierroboter
        </text>
        <text x={8} y={33} fontFamily={MONO} fontSize={5.6} fill="#9c6a66">
          Leuphana Universität
        </text>
      </g>

      {/* aluminium frame + bottle opener */}
      <g>
        <rect x={OPENER.x + 4} y={-20} width={6} height={OPENER.y - 5 + 20} fill="#c9ced6" stroke={INK} strokeWidth={0.9} />
        <rect x={OPENER.x + 6.2} y={-20} width={1.6} height={OPENER.y - 5 + 20} fill="#9aa3af" />
        <rect x={OPENER.x - 2} y={-20} width={6} height={4} fill="#c9ced6" stroke={INK} strokeWidth={0.9} />
        {/* opener plate with the lip that catches the cap */}
        <path
          d={`M${OPENER.x - 9} ${OPENER.y - 8} H${OPENER.x + 12} V${OPENER.y - 2.4} H${OPENER.x + 4.5} V${OPENER.y - 3.6} H${OPENER.x - 4.5} V${OPENER.y + 0.4} H${OPENER.x - 7} V${OPENER.y - 2.4} H${OPENER.x - 9} Z`}
          fill="#5a5f6b"
          stroke={INK}
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
        <rect x={OPENER.x + 7} y={OPENER.y - 6.6} width={2} height={2} fill="#d2d6dd" />
      </g>

      {/* bench */}
      <rect x={-10} y={BENCH} width={240} height={8} fill={`url(#${id("wood")})`} stroke={INK} strokeWidth={1.2} />
      <rect x={-10} y={BENCH + 8} width={240} height={2.5} fill="#b07a46" />
      <rect x={14} y={BENCH + 10} width={5} height={40} fill="#8c96a3" stroke={INK} strokeWidth={0.9} />
      <rect x={206} y={BENCH + 10} width={5} height={40} fill="#8c96a3" stroke={INK} strokeWidth={0.9} />

      {/* crate (bottles behind its front wall) */}
      <rect x={crate.x + 2} y={crate.y - 6} width={crate.w - 4} height={6} fill="#1f4d2b" />
      <Bottle cx={SLOTS[0]} by={BENCH - 1} />
      <Bottle cx={SLOTS[1]} by={BENCH - 1} />
      <g className="br-crate">
        <Bottle cx={SLOTS[2]} by={BENCH - 1} />
      </g>
      <g>
        <rect x={crate.x + 2} y={crate.y + 2} width={crate.w} height={BENCH - crate.y - 2} fill={INK} />
        <rect x={crate.x} y={crate.y} width={crate.w} height={BENCH - crate.y} fill="#2f7a44" stroke={INK} strokeWidth={1.2} />
        <rect x={crate.x + 1} y={crate.y + 1} width={crate.w - 2} height={2} fill="#4c9c62" />
        <rect x={crate.x + crate.w / 2 - 9} y={crate.y + 5} width={18} height={4.5} rx={2.2} fill="#1f4d2b" stroke={INK} strokeWidth={0.7} />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={crate.x + 5 + i * 13} y={crate.y + 13} width={8} height={5} fill="#286a3a" />
        ))}
      </g>

      {/* flying cap (after the pop) + comic burst */}
      <g className="br-cap">
        <g className="br-capfly" style={{ transformOrigin: `${r2(POP.x)}px ${r2(POP.y)}px` }}>
          <Cap cx={r2(POP.x)} cy={r2(POP.y)} />
        </g>
      </g>
      <g className="br-boom">
        <path
          d={`M${OPENER.x - 32} ${OPENER.y + 16} l5 -2 l-3 -5 l6 2 l1 -6 l4 5 l4 -4 l0 6 l6 -1 l-4 5 l5 3 l-6 1 l2 5 l-6 -3 l-3 5 l-2 -6 l-6 2 l3 -5 z`}
          fill="#ffe27a"
          stroke={INK}
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
        <text x={OPENER.x - 20.5} y={OPENER.y + 18.5} fontFamily={SANS} fontSize={6.2} fontWeight={800} fill={RED} textAnchor="middle">
          plopp!
        </text>
      </g>

      {/* the hand that takes the beer (reaches in from the left) */}
      <g className="br-hand">
        <g transform={`translate(${HAND.x} ${HAND.y})`}>
          <rect x={-70} y={-6} width={52} height={12} fill="#3b4a7a" stroke={INK} strokeWidth={1} />
          <rect x={-70} y={-6} width={52} height={2.5} fill="#56679e" />
          <rect x={-20} y={-7} width={4} height={14} fill="#e8ecf5" stroke={INK} strokeWidth={0.8} />
          <path d="M-16 -6 h8 q3 0 3 3 v7 q0 3 -3 3 h-8 z" fill="#f2c59b" stroke={INK} strokeWidth={0.9} />
          <g className="br-handbeer">
            <Bottle cx={0} by={25} cap={false} foam />
          </g>
          {/* fingers wrapping the bottle */}
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={-9} y={-5.4 + i * 3} width={13.5 - (i === 3 ? 2 : 0)} height={2.7} rx={1.3} fill="#f2c59b" stroke={INK} strokeWidth={0.7} />
          ))}
          <path d="M-11 -6 q2 -4 7 -3.4 l0.4 2 q-3 -0.6 -5.4 1.4 z" fill="#f2c59b" stroke={INK} strokeWidth={0.7} />
        </g>
      </g>

      {/* ── the UR5e ────────────────────────────────────────── */}
      <g>
        {/* cable to the control box */}
        <path d={`M${S.x + 8} ${BENCH - 4} q22 4 32 18`} fill="none" stroke="#2c2f3a" strokeWidth={1.8} />
        {/* base */}
        <rect x={S.x - 15} y={BENCH - 6} width={30} height={6} fill="#5f6673" stroke={INK} strokeWidth={1} />
        <rect x={S.x - 10} y={S.y + 6} width={20} height={BENCH - 6 - S.y - 6} fill={STEEL} stroke={INK} strokeWidth={1} />
        <rect x={S.x - 10} y={S.y + 6} width={4} height={BENCH - 12 - S.y} fill="#fff" opacity={0.8} />
        <rect x={S.x - 11} y={BENCH - 16} width={22} height={4} fill={UR} stroke={INK} strokeWidth={0.8} />
        <rect x={S.x - 2} y={S.y + 10} width={11} height={4} rx={0.8} fill="#2c2f3a" />
        <text x={S.x + 3.6} y={S.y + 13.1} fontFamily={MONO} fontSize={2.8} fill="#fff" textAnchor="middle" fontWeight={700}>
          UR5e
        </text>

        <g className="br-j0">
          {/* upper arm */}
          <rect x={S.x} y={S.y - 5.5} width={L1} height={11} rx={5} fill={STEEL} stroke={INK} strokeWidth={1.1} />
          <rect x={S.x + 6} y={S.y - 4} width={L1 - 12} height={2.4} rx={1} fill="#fff" />
          <rect x={S.x + 6} y={S.y + 2.4} width={L1 - 12} height={1.8} rx={0.9} fill={STEEL_DK} />
          <g className="br-j1">
            {/* forearm */}
            <rect x={E0.x} y={E0.y - 4.5} width={L2} height={9} rx={4} fill={STEEL} stroke={INK} strokeWidth={1.1} />
            <rect x={E0.x + 6} y={E0.y - 3.2} width={L2 - 12} height={2} rx={1} fill="#fff" />
            <rect x={E0.x + 6} y={E0.y + 1.8} width={L2 - 12} height={1.6} rx={0.8} fill={STEEL_DK} />
            <g className="br-j2">
              {/* tool, drawn as it looks when pointing left (phi = 180) */}
              <g transform={`rotate(180 ${G0.x} ${G0.y})`}>
                <g className="br-held">
                  <Bottle cx={G0.x - GRIP_DX} by={G0.y + 25} cap={false} foam="br-foam" />
                  <g className="br-capon">
                    <Cap cx={G0.x - GRIP_DX} cy={G0.y + CAP_DY} />
                  </g>
                </g>
                {/* wrist flange + gripper palm */}
                <rect x={G0.x + 8} y={G0.y - 4} width={9} height={8} fill={STEEL} stroke={INK} strokeWidth={1} />
                <rect x={G0.x + 11} y={G0.y - 4} width={2.4} height={8} fill={UR} />
                <rect x={G0.x} y={G0.y - 8} width={8} height={16} rx={1} fill="#3b3f4a" stroke={INK} strokeWidth={1} />
                <rect x={G0.x + 1.5} y={G0.y - 6.5} width={1.6} height={13} fill="#5c6270" />
                {/* fingers (top/bottom; animated open → closed → open) */}
                <g className="br-fa">
                  <path d={`M${G0.x} ${G0.y - 8} h-11 v3 h-1.6 v2.4 h-1.4 v-5.4 z`} fill="#3b3f4a" stroke={INK} strokeWidth={0.8} />
                </g>
                <g className="br-fb">
                  <path d={`M${G0.x} ${G0.y + 8} h-11 v-3 h-1.6 v-2.4 h-1.4 v5.4 z`} fill="#3b3f4a" stroke={INK} strokeWidth={0.8} />
                </g>
              </g>
              {/* wrist joint */}
              <circle cx={W0.x} cy={W0.y} r={6.2} fill={UR} stroke={INK} strokeWidth={1.1} />
              <circle cx={W0.x} cy={W0.y} r={3.2} fill={UR_DK} />
            </g>
            {/* elbow joint */}
            <circle cx={E0.x} cy={E0.y} r={7.6} fill={UR} stroke={INK} strokeWidth={1.1} />
            <circle cx={E0.x} cy={E0.y} r={4} fill={UR_DK} />
            <circle cx={E0.x - 1.6} cy={E0.y - 1.6} r={1.4} fill="#9cc8ee" />
          </g>
        </g>
        {/* shoulder joint */}
        <circle cx={S.x} cy={S.y} r={9} fill={UR} stroke={INK} strokeWidth={1.2} />
        <circle cx={S.x} cy={S.y} r={4.8} fill={UR_DK} />
        <circle cx={S.x - 2} cy={S.y - 2} r={1.7} fill="#9cc8ee" />
      </g>

      {/* "Prost!" bubble once the hand has the beer */}
      <g className="br-prost">
        <rect x={96} y={20} width={36} height={13} rx={2} fill={INK} transform="translate(1.5 1.5)" />
        <rect x={96} y={20} width={36} height={13} rx={2} fill="#fff" stroke={INK} strokeWidth={1} />
        <path d="M101 33 l-8 4 l13 -4 z" fill="#fff" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
        <rect x={100} y={32.2} width={7} height={1.4} fill="#fff" />
        <text x={114} y={29.2} fontFamily={SANS} fontSize={8} fontWeight={800} fill={RED} textAnchor="middle">
          Prost!
        </text>
      </g>

      {/* ── controller UI ("Universal Bieröffner") ──────────── */}
      <g>
        <rect x={px + 3} y={9} width={pw} height={176} fill={INK} />
        <rect x={px} y={6} width={pw} height={176} fill="#fff" stroke={INK} strokeWidth={1.2} />
        <rect x={px} y={6} width={pw} height={16} fill={RED} stroke={INK} strokeWidth={1.2} />
        <text x={px + 6} y={17} fontFamily={SANS} fontSize={8} fontWeight={800} fill="#fff">
          Universal Bieröffner
        </text>
        <rect x={px + pw - 23} y={10} width={18} height={8} rx={1.5} fill="#f19b9b" />
        <text x={px + pw - 14} y={15.8} fontFamily={SANS} fontSize={4.6} fill={RED} textAnchor="middle" fontWeight={700}>
          Logs
        </text>

        <g fontFamily={SANS}>
          <text x={px + 7} y={33} fontSize={5.6} fontWeight={700} fill={RED}>
            Biere übrig:
          </text>
          <text className="br-n3" x={px + 7} y={45} fontSize={11} fill={RED}>
            3 Stück
          </text>
          <text className="br-n2" x={px + 7} y={45} fontSize={11} fill={RED}>
            2 Stück
          </text>

          <text x={px + 72} y={33} fontSize={5.6} fontWeight={700} fill={RED}>
            Aktion:
          </text>
          <g fontSize={7.4}>
            <text className="br-act0" x={px + 72} y={43} fill="#d9a3a0">
              keine
            </text>
            <text className="br-act1" x={px + 72} y={43} fill={RED}>
              Flasche greifen
            </text>
            <text className="br-act2" x={px + 72} y={43} fill={RED}>
              Öffnen
            </text>
            <text className="br-act3" x={px + 72} y={43} fill={RED}>
              Servieren
            </text>
          </g>

          <text x={px + 7} y={57} fontSize={5.6} fontWeight={700} fill={RED}>
            Status:
          </text>
          <g fontSize={7.4}>
            <text className="br-st0" x={px + 30} y={57.4} fill="#d9a3a0">
              Bereit
            </text>
            <text className="br-st1" x={px + 30} y={57.4} fill={RED}>
              Läuft …
            </text>
            <text className="br-st2" x={px + 30} y={57.4} fill="#1f7a3e">
              Fertig. Prost!
            </text>
          </g>
        </g>

        {/* crate slots */}
        <g transform={`translate(${px + 98} 50)`}>
          {[0, 1, 2].map((i) => (
            <rect key={i} x={i * 10} y={0} width={8} height={8} rx={1.5} fill="#fde2e2" stroke={RED} strokeWidth={0.7} />
          ))}
          <circle cx={4} cy={4} r={2.2} fill={GLASS} />
          <circle cx={14} cy={4} r={2.2} fill={GLASS} />
          <circle className="br-slot2" cx={24} cy={4} r={2.2} fill={GLASS} />
        </g>

        {/* logs */}
        <rect x={px + 6} y={64} width={pw - 12} height={70} rx={2} fill="#fde2e2" />
        <text x={px + 10} y={73} fontFamily={SANS} fontSize={6} fontWeight={800} fill={RED}>
          Logs
        </text>
        <g fontFamily={MONO} fontSize={4.9}>
          <text x={px + 10} y={82}>
            <tspan fill="#7c3aed">client</tspan>
            <tspan fill={INK} fontWeight={700}> connected</tspan>
            <tspan fill="#6b4a48"> Connection established</tspan>
          </text>
          <text x={px + 10} y={90}>
            <tspan fill="#c2410c">beer</tspan>
            <tspan fill={INK} fontWeight={700}> slots</tspan>
            <tspan fill="#6b4a48"> Available Slots: [1,1,1]</tspan>
          </text>
          <text className="br-log3" x={px + 10} y={98}>
            <tspan fill="#475569">robot</tspan>
            <tspan fill={INK} fontWeight={700}> xmlrpc</tspan>
            <tspan fill="#6b4a48"> get_beer(slot: 2)</tspan>
          </text>
          <text className="br-log4" x={px + 10} y={106}>
            <tspan fill="#475569">robot</tspan>
            <tspan fill={INK} fontWeight={700}> opener</tspan>
            <tspan fill="#6b4a48"> cap off ✓</tspan>
          </text>
          <text className="br-log5" x={px + 10} y={114}>
            <tspan fill="#c2410c">beer</tspan>
            <tspan fill={INK} fontWeight={700}> slots</tspan>
            <tspan fill="#6b4a48"> Available Slots: [1,1,0]</tspan>
          </text>
        </g>

        {/* the big button */}
        <rect x={px + 8} y={142} width={pw - 14} height={32} rx={2} fill="#4d0f0f" />
        <g className="br-btn">
          <rect x={px + 6} y={140} width={pw - 14} height={32} rx={2} fill={RED} stroke={INK} strokeWidth={1} />
          <text x={px + 10} y={159.5} fontFamily={SANS} fontSize={8.2} fontWeight={800} fill="#fff">
            Mach mir ein Bier auf!
          </text>
          <Mug x={px + pw - 23} y={150} />
        </g>
        <g className="br-cursor">
          <g transform={`translate(${px + 96} 158)`}>
            <Cursor />
          </g>
        </g>
      </g>
    </svg>
  );
};
