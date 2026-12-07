import React from "react";
import type { ArtProps } from "./kit";
import "./chrome-dino.css";

// chrome-dino-machine-learning: an homage to Chrome's offline dino game (its
// grey-on-white pixel look, our own sprites: a chunky dino wearing a sensor
// cap with an antenna, since a neural network is at the controls). One
// generation of ten genomes runs at once as translucent ghosts; the network
// panel shows what the best one sees (distance, width and speed of the next
// obstacle, a 3-4-1 perceptron like the repo's) and its single output, which
// maps to duck / run / jump. Ghosts that jump too early, too late or not at
// all drop out at the cacti; two jump into the bird; the best one ducks
// under it. Then the best four are kept and bred for the next generation.
//
// One shared 9s CSS timeline for the run (generated below, identical on the
// server and client), plus a few tiny cycles (legs, wings, ground) that only
// run while active. Inactive: a still frame of the generation mid-run.

const MONO = "ui-monospace, 'JetBrains Mono', 'SF Mono', Menlo, Consolas, monospace";
const G = "#535353"; // Chrome's dino grey
const LIGHT = "#d6d6d6";
const BG = "#f7f7f7";
const ACC = "#2f7df6"; // the network's colour

export const T = 9;
const REST_AT = 0.452; // mid-run: ghosts dropping out at the double cactus

const r2 = (n: number) => Math.round(n * 100) / 100;
const pct = (t: number) => `${r2(Math.min(100, Math.max(0, t * 100)))}%`;
const f = (sec: number) => sec / T; // seconds → loop fraction

/** Opacity on during [a, b) (fractions of the loop), off otherwise */
function show(name: string, ranges: [number, number][]) {
  const stops = [`0%{opacity:${ranges[0][0] <= 0 ? 1 : 0}}`];
  for (const [a, b] of ranges) stops.push(`${pct(a)}{opacity:1}`, `${pct(b)}{opacity:0}`);
  return `@keyframes ${name}{${stops.join("")}}`;
}

// ── Sprites (rows of characters, merged into one <path> per colour) ─────────
const PAL: Record<string, string> = { "#": G, w: "#fff", a: ACC, l: "#9a9a9a" };
const Sprite: React.FC<{ rows: string[]; x: number; y: number; pal?: Record<string, string> }> = ({
  rows,
  x,
  y,
  pal = PAL,
}) => {
  const d: Record<string, string> = {};
  rows.forEach((row, j) => {
    let i = 0;
    while (i < row.length) {
      const c = row[i];
      let n = 1;
      while (i + n < row.length && row[i + n] === c) n++;
      if (pal[c]) d[c] = (d[c] ?? "") + `M${x + i} ${y + j}h${n}v1h${-n}z`;
      i += n;
    }
  });
  return (
    <g shapeRendering="crispEdges">
      {Object.entries(d).map(([c, p]) => (
        <path key={c} fill={pal[c]} d={p} />
      ))}
    </g>
  );
};

// Our dino (not Google's sprite): 24×22, feet on the last row, wearing a
// sensor cap with an antenna since a network is doing the steering.
const DINO_TOP = [
  "................a.......",
  "................l.......",
  "..............aaaaa.....",
  ".............########...",
  "............##w#######..",
  "............##########..",
  "............##########..",
  "............#####.......",
  "............########....",
  "#..........######.......",
  "#.........########......",
  "##.......############...",
  "###.....##########.#....",
  "####...###########......",
  "#####.############......",
  ".#################......",
  "..###############.......",
  "...#############........",
  "....###########.........",
];
const DEAD_EYE = ["w.w", ".w.", "w.w"];
const LEGS_A = ["....####..###...........", "....##.....#............", "....##.....##..........."];
const LEGS_B = ["....####..###...........", ".....#.....##...........", ".....##................."];
// ducking: long and low, 30×13
const DUCK = [
  "........................a.....",
  "........................l.....",
  "......................aaaaa...",
  ".....................########.",
  "#.....##########....##w#######",
  "##..#############..###########",
  "#############################.",
  ".#####################........",
  "..###################.#######.",
  "...################.##.......",
  "....####...####...............",
  "....##.....##.................",
  "....#......###................",
];
const CACTUS_S = [
  "...##...",
  "..####..",
  "..####.#",
  "#.####.#",
  "#.####.#",
  "#.######",
  "######..",
  "..####..",
  "..####..",
  "..####..",
  "..####..",
  "..####..",
  "..####..",
  "..####..",
  "..####..",
  "..####..",
  "..####..",
  "..####..",
];
const CACTUS_L = [
  "....##.........",
  "...####........",
  "...####.#...#..",
  ".#.####.#..###.",
  ".#.####.#..###.",
  ".#.####.#.####.",
  ".#.######.####.",
  ".#######..####.",
  "...####.#.####.",
  "...####.#.####.",
  "...####.#####..",
  "...####...###..",
  "...####...###..",
  "...####...###..",
  "...####...###..",
  "...####...###..",
  "...####...###..",
  "...####...###..",
  "...####...###..",
  "...####...###..",
  "...####...###..",
  "...####...###..",
  "...####...###..",
];
// a chunky crow (two wing frames), flying left at head height
const BIRD_UP = [
  ".......##...##....",
  "......###..###....",
  ".....####.####....",
  "....##########....",
  "..##w########.....",
  "####.########.....",
  "....##########....",
  ".....########.##..",
  "......#..#.....#..",
];
const BIRD_DN = [
  "..................",
  "..................",
  "..................",
  "....##########....",
  "..##w########.....",
  "####.#########....",
  "....###########...",
  ".....########.##..",
  "......#####....#..",
  "........###.......",
  "........##........",
];

// ── The run ─────────────────────────────────────────────────────────────────
// The game world is drawn at K× (Chrome's chunky pixels); these are world units
const K = 1.6;
const GROUND = 95;
const DX = 22; // dino sprite left edge
const FRONT = DX + 21;
const V = 95; // world speed, units/s
const X0 = 250; // obstacles enter here
const JUMP = 0.62; // s
const APEX = 38;

type Obstacle = { hit: number; kind: "s" | "l" | "bird"; w: number };
const OBS: Obstacle[] = [
  { hit: 2.3, kind: "s", w: 8 },
  { hit: 4.2, kind: "l", w: 15 },
  { hit: 6.1, kind: "bird", w: 16 },
];
const spawn = (o: Obstacle) => o.hit - (X0 - FRONT) / V;

type Genome = { jumps: number[]; duck?: number; dies?: number };
// jumps = jump start times (s); dies = time of the crash
const j = (hit: number, early = 0) => hit - JUMP / 2 - early;
const GENOMES: Genome[] = [
  { jumps: [j(2.3), j(4.2)], duck: 6.1 }, // the best one
  { jumps: [], dies: 2.26 },
  { jumps: [], dies: 2.26 },
  { jumps: [j(2.3, 0.33)], dies: 2.3 },
  { jumps: [j(2.3, 0.36)], dies: 2.32 },
  { jumps: [j(2.3)], dies: 4.16 },
  { jumps: [j(2.3, 0.04), j(4.2, -0.24)], dies: 4.2 },
  { jumps: [j(2.3, -0.03), j(4.2, 0.34)], dies: 4.24 },
  { jumps: [j(2.3, 0.02), j(4.2, 0.02), j(6.1, -0.2)], dies: 6.08 }, // jumps into the bird
  { jumps: [j(2.3, -0.02), j(4.2, 0.03), j(6.1, -0.23)], dies: 6.12 },
];
const ALIVE = (t: number) => GENOMES.filter((g) => g.dies === undefined || g.dies > t).length;
const DEATHS = [...new Set(GENOMES.flatMap((g) => (g.dies ? [g.dies] : [])))].sort((a, b) => a - b);
const EVOLVE = 7.1; // s: the "breed" banner
const RESPAWN = 8.5;

function jumpCss(i: number, g: Genome) {
  const fr: string[] = ["0%{transform:translate(0,0)}"];
  for (const s of g.jumps) {
    const n = 8;
    fr.push(`${pct(f(s) - 0.0005)}{transform:translate(0,0)}`);
    for (let k = 0; k <= n; k++) {
      const u = k / n;
      fr.push(`${pct(f(s + JUMP * u))}{transform:translate(0,${r2(-APEX * 4 * u * (1 - u))}px)}`);
    }
  }
  fr.push("100%{transform:translate(0,0)}");
  return `@keyframes cd-jump${i}{${fr.join("")}}`;
}

function deathCss(i: number, g: Genome) {
  if (g.dies === undefined)
    return `@keyframes cd-die${i}{0%,100%{transform:translate(0,0);opacity:1}}`;
  const d = f(g.dies);
  return (
    `@keyframes cd-die${i}{0%,${pct(d)}{transform:translate(0,0);opacity:1}` +
    `${pct(d + f(0.12))}{transform:translate(${r2(-V * 0.12)}px,0);opacity:1}` +
    `${pct(d + f(0.7))}{transform:translate(${r2(-V * 0.7)}px,0);opacity:0}` +
    `${pct(f(RESPAWN) - 0.001)}{transform:translate(0,0);opacity:0}` +
    `${pct(f(RESPAWN + 0.4))},100%{transform:translate(0,0);opacity:1}}`
  );
}

function obstacleCss(i: number, o: Obstacle) {
  const s = spawn(o);
  const out = s + (X0 + 30) / V; // fully off screen on the left
  return `@keyframes cd-ob${i}{0%,${pct(f(s))}{transform:translate(0,0)}${pct(f(out))},100%{transform:translate(${r2(-(X0 + 30))}px,0)}}`;
}

/** The best dino's "distance to the next obstacle" (sensor ray + input bar) */
function rayCss(name: string, scale: number) {
  const fr: string[] = [`0%,${pct(f(spawn(OBS[0])))}{transform:scaleX(${r2((X0 - FRONT) * scale)})}`];
  OBS.forEach((o, k) => {
    const s = Math.max(spawn(o), k ? OBS[k - 1].hit : 0);
    const x = X0 - V * (s - spawn(o));
    fr.push(`${pct(f(s) + 0.0005)}{transform:scaleX(${r2((x - FRONT) * scale)})}`);
    fr.push(`${pct(f(o.hit))}{transform:scaleX(0)}`);
  });
  fr.push(`${pct(f(OBS[2].hit) + 0.001)},100%{transform:scaleX(0)}`);
  return `@keyframes ${name}{${fr.join("")}}`;
}

/** The network's output: 0.5 = run, high = jump, low = duck */
function needleCss() {
  const best = GENOMES[0];
  const at = (v: number) => `transform:translate(${r2((v - 0.5) * 56)}px,0)`;
  const fr = [`0%{${at(0.5)}}`];
  for (const s of best.jumps) fr.push(`${pct(f(s - 0.12))}{${at(0.5)}}`, `${pct(f(s - 0.02))}{${at(0.86)}}`, `${pct(f(s + 0.16))}{${at(0.86)}}`, `${pct(f(s + 0.3))}{${at(0.5)}}`);
  const d = best.duck!;
  fr.push(`${pct(f(d - 0.5))}{${at(0.5)}}`, `${pct(f(d - 0.4))}{${at(0.14)}}`, `${pct(f(d + 0.2))}{${at(0.14)}}`, `${pct(f(d + 0.32))}{${at(0.5)}}`);
  fr.push(`100%{${at(0.5)}}`);
  return `@keyframes cd-needle{${fr.join("")}}`;
}

const SCORES = Array.from({ length: 12 }, (_, k) => k);
const scoreAt = (k: number) => String(Math.round((k * T * 9.4) / SCORES.length)).padStart(5, "0");

const CSS = [
  ...GENOMES.map((g, i) => jumpCss(i, g) + deathCss(i, g)),
  ...GENOMES.map((g, i) => (g.dies ? show(`cd-x${i}`, [[f(g.dies), f(RESPAWN)]]) : "")),
  ...GENOMES.map((g, i) => (g.dies ? show(`cd-dot${i}`, [[0, f(g.dies)], [f(RESPAWN + 0.2), 1]]) : "")),
  ...OBS.map((o, i) => obstacleCss(i, o)),
  rayCss("cd-ray", 1),
  rayCss("cd-in0", 1 / (X0 - FRONT)),
  needleCss(),
  // best dino: stand ↔ duck
  show("cd-stand", [[0, f(OBS[2].hit - 0.42)], [f(OBS[2].hit + 0.22), 1]]),
  show("cd-duck", [[f(OBS[2].hit - 0.42), f(OBS[2].hit + 0.22)]]),
  // output lamps
  show("cd-ojump", GENOMES[0].jumps.map((s) => [f(s - 0.04), f(s + 0.24)] as [number, number])),
  show("cd-oduck", [[f(OBS[2].hit - 0.42), f(OBS[2].hit + 0.22)]]),
  // obstacle width input (per obstacle)
  ...OBS.map((o, k) => show(`cd-w${k}`, [[k ? f(OBS[k - 1].hit) : 0, f(o.hit)]])),
  // alive counter
  ...[...DEATHS, 99].map((d, k) => {
    const from = k ? f(DEATHS[k - 1]) : 0;
    const to = d === 99 ? f(RESPAWN + 0.2) : f(d);
    return show(`cd-alive${k}`, k ? [[from, to]] : [[0, to], [f(RESPAWN + 0.2), 1]]);
  }),
  ...SCORES.map((k) => show(`cd-s${k}`, [[f(k * (EVOLVE / SCORES.length)), f((k + 1) * (EVOLVE / SCORES.length))]])),
  show("cd-sfin", [[f(EVOLVE), 1]]),
  show("cd-log0", [[0, f(EVOLVE)]]),
  show("cd-log1", [[f(EVOLVE), 1]]),
  show("cd-banner", [[f(EVOLVE), f(RESPAWN + 0.3)]]),
  show("cd-top4", [[f(EVOLVE + 0.3), f(RESPAWN + 0.3)]]),
].join("");

// ── Pieces ──────────────────────────────────────────────────────────────────

const Dino: React.FC<{ x: number; dead?: string }> = ({ x, dead }) => {
  const top = GROUND - DINO_TOP.length - LEGS_A.length;
  return (
    <g>
      <Sprite rows={DINO_TOP} x={x} y={top} />
      <g className="cd-legA">
        <Sprite rows={LEGS_A} x={x} y={GROUND - LEGS_A.length} />
      </g>
      <g className="cd-legB">
        <Sprite rows={LEGS_B} x={x} y={GROUND - LEGS_B.length} />
      </g>
      {dead && (
        <g className={dead}>
          <Sprite rows={DEAD_EYE} x={x + 13} y={top + 3} pal={{ ".": G, w: "#fff" }} />
        </g>
      )}
    </g>
  );
};

const Cloud: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <path
    d={`M${x} ${y + 8}h4v-2h3v-3h3v-2h8v2h3v3h3v2h2v1h-26z`}
    fill="#fff"
    stroke={LIGHT}
    strokeWidth={1}
    shapeRendering="crispEdges"
  />
);

const Digits: React.FC<{ x: number; y: number; text: string; className?: string; fill?: string }> = ({
  x,
  y,
  text,
  className,
  fill = G,
}) => (
  <text className={className} x={x} y={y} fontFamily={MONO} fontSize={8.6} fontWeight={700} fill={fill} letterSpacing={0.8}>
    {text}
  </text>
);

export const ChromeDinoArt: React.FC<ArtProps> = ({ active, aspect }) => {
  const tall = aspect < 1.9;
  const vb = tall ? "0 -12 384 216" : "0 0 384 192";
  const NX = 268; // network panel
  const NY = 24;
  const inY = [NY + 16, NY + 30, NY + 44];
  const hidY = [NY + 13, NY + 24, NY + 35, NY + 46];
  const outY = NY + 30;
  const cx = { in: NX + 34, hid: NX + 62, out: NX + 88 };

  return (
    <svg
      key={active ? "on" : "off"}
      viewBox={vb}
      preserveAspectRatio="xMidYMid slice"
      className={`cd-root absolute inset-0 w-full h-full block${active ? " cd-on" : ""}`}
      style={{ "--cd-t": `${T}s`, "--cd-d": `${-REST_AT * T}s` } as React.CSSProperties}
      role="img"
      aria-label="chrome-dino-machine-learning: a homage to Chrome's offline dinosaur game. Ten translucent dinos, one generation of neural networks, run at once; those that jump too early, too late or not at all drop out at the cacti, two jump into a bird, and the best one ducks under it. A panel shows the network's inputs (obstacle distance, width, speed) and its output choosing duck, run or jump; the best four are then bred into the next generation."
    >
      <style>{CSS}</style>
      <rect x={-10} y={-20} width={410} height={240} fill={BG} />

      {/* clouds */}
      <g className="cd-cloudA">
        <Cloud x={150} y={34} />
      </g>
      <g className="cd-cloudB">
        <Cloud x={60} y={62} />
      </g>

      {/* HUD */}
      <text x={10} y={18} fontFamily={MONO} fontSize={7.4} fontWeight={700} fill={G} letterSpacing={0.6}>
        GEN 7
      </text>
      <g fontFamily={MONO} fontSize={7.4} fill={G}>
        {[...DEATHS, 99].map((_, k) => {
          const n = k === 0 ? 10 : ALIVE(DEATHS[k - 1]);
          return (
            <text key={k} className={`cd-alive${k}`} x={44} y={18} letterSpacing={0.6}>
              ALIVE {String(n).padStart(2, " ")}/10
            </text>
          );
        })}
      </g>
      {/* alive dots */}
      <g>
        {GENOMES.map((g, i) => (
          <g key={i}>
            <rect x={11 + i * 7} y={23} width={5} height={5} fill="none" stroke={LIGHT} shapeRendering="crispEdges" />
            <rect className={`cd-dot${i}`} x={12 + i * 7} y={24} width={3} height={3} fill={i === 0 ? ACC : G} shapeRendering="crispEdges" />
          </g>
        ))}
      </g>
      <Digits x={160} y={18} text="HI 00812" fill="#9a9a9a" />
      {SCORES.map((k) => (
        <Digits key={k} className={`cd-s${k}`} x={210} y={18} text={scoreAt(k)} />
      ))}
      <Digits className="cd-sfin" x={210} y={18} text={scoreAt(SCORES.length)} />

      {/* ── neural network panel ─────────────────────────── */}
      <g>
        <rect x={NX} y={NY} width={108} height={64} fill="#fff" stroke={LIGHT} shapeRendering="crispEdges" />
        <text x={NX + 4} y={NY - 3} fontFamily={MONO} fontSize={5.2} fill="#9a9a9a">
          genome #1 · 3-4-1
        </text>
        {/* connections */}
        <g stroke="#cfcfcf" strokeWidth={0.6}>
          {inY.map((a) => hidY.map((b) => <line key={`${a}-${b}`} x1={cx.in} y1={a} x2={cx.hid} y2={b} />))}
          {hidY.map((b) => (
            <line key={b} x1={cx.hid} y1={b} x2={cx.out} y2={outY} />
          ))}
        </g>
        <g className="cd-ojump" stroke={ACC} strokeWidth={0.8} opacity={0.9}>
          {hidY.map((b, k) => (k % 2 === 0 ? <line key={b} x1={cx.hid} y1={b} x2={cx.out} y2={outY} /> : null))}
          <line x1={cx.in} y1={inY[0]} x2={cx.hid} y2={hidY[0]} />
          <line x1={cx.in} y1={inY[0]} x2={cx.hid} y2={hidY[2]} />
        </g>
        <g className="cd-oduck" stroke={ACC} strokeWidth={0.8} opacity={0.9}>
          {hidY.map((b, k) => (k % 2 === 1 ? <line key={b} x1={cx.hid} y1={b} x2={cx.out} y2={outY} /> : null))}
          <line x1={cx.in} y1={inY[1]} x2={cx.hid} y2={hidY[1]} />
          <line x1={cx.in} y1={inY[2]} x2={cx.hid} y2={hidY[3]} />
        </g>
        {/* inputs with live bars */}
        {["dist", "width", "speed"].map((l, k) => (
          <g key={l}>
            <text x={NX + 4} y={inY[k] + 1.8} fontFamily={MONO} fontSize={4.8} fill={G}>
              {l}
            </text>
            <circle cx={cx.in} cy={inY[k]} r={3} fill="#fff" stroke={G} strokeWidth={0.9} />
          </g>
        ))}
        <rect x={NX + 4} y={inY[0] + 3.4} width={22} height={1.6} fill="#ececec" />
        <rect className="cd-in0" x={NX + 4} y={inY[0] + 3.4} width={22} height={1.6} fill={ACC} />
        {OBS.map((o, k) => (
          <rect key={k} className={`cd-w${k}`} x={NX + 4} y={inY[1] + 3.4} width={(o.w / 16) * 22} height={1.6} fill={ACC} />
        ))}
        <rect x={NX + 4} y={inY[2] + 3.4} width={14} height={1.6} fill={ACC} />
        {hidY.map((b) => (
          <circle key={b} cx={cx.hid} cy={b} r={2.6} fill="#fff" stroke={G} strokeWidth={0.9} />
        ))}
        <circle cx={cx.out} cy={outY} r={3.6} fill="#fff" stroke={G} strokeWidth={0.9} />
        <circle className="cd-ojump" cx={cx.out} cy={outY} r={2.2} fill={ACC} />
        <circle className="cd-oduck" cx={cx.out} cy={outY} r={2.2} fill={ACC} />
        <g fontFamily={MONO} fontSize={4.8} fontWeight={700}>
          <text className="cd-ojump" x={cx.out + 6} y={outY + 1.8} fill={ACC}>
            JUMP
          </text>
          <text className="cd-oduck" x={cx.out + 6} y={outY + 1.8} fill={ACC}>
            DUCK
          </text>
        </g>
        {/* output meter: <0.45 duck | run | >0.55 jump */}
        <g transform={`translate(${NX + 26} ${NY + 54})`}>
          <rect x={0} y={0} width={25.2} height={4} fill="#ececec" shapeRendering="crispEdges" />
          <rect x={25.2} y={0} width={5.6} height={4} fill="#dcdcdc" shapeRendering="crispEdges" />
          <rect x={30.8} y={0} width={25.2} height={4} fill="#ececec" shapeRendering="crispEdges" />
          <text x={0} y={9.4} fontFamily={MONO} fontSize={4.2} fill="#8a8a8a">
            duck
          </text>
          <text x={28} y={9.4} fontFamily={MONO} fontSize={4.2} fill="#8a8a8a" textAnchor="middle">
            run
          </text>
          <text x={56} y={9.4} fontFamily={MONO} fontSize={4.2} fill="#8a8a8a" textAnchor="end">
            jump
          </text>
          <g className="cd-needle">
            <rect x={27} y={-1.5} width={2} height={7} fill={ACC} shapeRendering="crispEdges" />
          </g>
        </g>
      </g>

      <g transform={`scale(${K})`}>
      {/* ground */}
      <rect x={-10} y={GROUND - 1} width={410} height={1} fill={G} shapeRendering="crispEdges" />
      <g className="cd-ground">
        {Array.from({ length: 16 }, (_, k) => (
          <g key={k} shapeRendering="crispEdges">
            <rect x={k * 30 + 4} y={GROUND + 3} width={3} height={1} fill={G} />
            <rect x={k * 30 + 17} y={GROUND + 6} width={2} height={1} fill={G} />
            <rect x={k * 30 + 24} y={GROUND} width={4} height={1} fill={G} />
          </g>
        ))}
      </g>

      {/* obstacles */}
      <g className="cd-ob0">
        <Sprite rows={CACTUS_S} x={X0} y={GROUND - CACTUS_S.length} />
      </g>
      <g className="cd-ob1">
        <Sprite rows={CACTUS_L} x={X0} y={GROUND - CACTUS_L.length} />
      </g>
      <g className="cd-ob2">
        <g className="cd-wingA">
          <Sprite rows={BIRD_UP} x={X0} y={GROUND - 24} />
        </g>
        <g className="cd-wingB">
          <Sprite rows={BIRD_DN} x={X0} y={GROUND - 24} />
        </g>
      </g>

      {/* the best one's sensor ray to the next obstacle */}
      <rect className="cd-ray" x={FRONT + 1} y={GROUND - 10} width={1} height={0.7} fill={ACC} opacity={0.75} />

      {/* the generation: nine ghosts, then the best one on top */}
      {GENOMES.map((g, i) =>
        i === 0 ? null : (
          <g key={i} className={`cd-die${i}`}>
            <g className={`cd-jump${i}`} opacity={0.3}>
              <Dino x={DX - 6 + ((i * 7) % 11)} dead={`cd-x${i}`} />
            </g>
          </g>
        ),
      )}
      <g className="cd-jump0">
        <g className="cd-stand">
          <Dino x={DX} />
        </g>
        <g className="cd-duck">
          <Sprite rows={DUCK} x={DX - 4} y={GROUND - DUCK.length} />
        </g>
      </g>

      </g>

      {/* evolve banner */}
      <g className="cd-banner">
        <rect x={102} y={84} width={180} height={30} fill="#fff" stroke={G} shapeRendering="crispEdges" />
        <text x={192} y={96} fontFamily={MONO} fontSize={7.4} fontWeight={700} fill={G} textAnchor="middle" letterSpacing={0.6}>
          N E X T &#160; G E N
        </text>
        <text className="cd-top4" x={192} y={107} fontFamily={MONO} fontSize={5.6} fill={ACC} textAnchor="middle">
          best 4 kept · crossover + mutation → gen 8
        </text>
      </g>

      {/* console */}
      <rect x={-10} y={164} width={410} height={60} fill="#efefef" />
      <rect x={-10} y={164} width={410} height={1} fill={LIGHT} shapeRendering="crispEdges" />
      <g fontFamily={MONO} fontSize={5.8}>
        <text x={10} y={175} fill="#8a8a8a">
          $ node ai/index.js
        </text>
        <text className="cd-log0" x={10} y={184} fill={G}>
          &gt; n <tspan fill="#8a8a8a">· running generation 7 · 10 genomes in the browser</tspan>
        </text>
        <text className="cd-log1" x={10} y={184} fill={G}>
          &gt; e <tspan fill="#8a8a8a">· evolving · keep best 4 · crossover + mutation</tspan>
        </text>
      </g>
    </svg>
  );
};
