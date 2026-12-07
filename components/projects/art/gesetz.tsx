import React from "react";
import type { ArtProps } from "./kit";
import "./gesetz.css";

// Gesetz ("law"): a pixel courtroom. The law tablets on the left are the
// gesetz.config.ts rules (§1..§6); source files walk stop-and-go through the
// CHECK gate in front of the bench, where ESLint, Vitest, PHPStan and tsc sit
// alongside the Gesetz judge. Each file gets scanned, the gavel slams and it
// is stamped: God.php (812 lines) breaks §1 and drops through the trapdoor,
// the STRUCTURE row on the report board flashes, and the verdict stays PASS
// (all categories above threshold), as in the README's example report.
//
// Everything is SVG drawn once; motion is CSS transform/opacity keyframes that
// are always attached but paused unless `active` (see gesetz.css). The still
// frame (t = 0) is the God.php verdict moment.

// ── 3×5 pixel font ──────────────────────────────────────────────────────────
const FONT: Record<string, string> = {
  A: ".#. #.# ### #.# #.#", B: "##. #.# ##. #.# ##.", C: ".## #.. #.. #.. .##",
  D: "##. #.# #.# #.# ##.", E: "### #.. ##. #.. ###", F: "### #.. ##. #.. #..",
  G: ".## #.. #.# #.# .##", H: "#.# #.# ### #.# #.#", I: "### .#. .#. .#. ###",
  J: "..# ..# ..# #.# .#.", K: "#.# #.# ##. #.# #.#", L: "#.. #.. #.. #.. ###",
  M: "#.# ### ### #.# #.#", N: "##. #.# #.# #.# #.#", O: ".#. #.# #.# #.# .#.",
  P: "##. #.# ##. #.. #..", Q: ".#. #.# #.# ##. .##", R: "##. #.# ##. #.# #.#",
  S: ".## #.. .#. ..# ##.", T: "### .#. .#. .#. .#.", U: "#.# #.# #.# #.# ###",
  V: "#.# #.# #.# #.# .#.", W: "#.# #.# ### ### #.#", X: "#.# #.# .#. #.# #.#",
  Y: "#.# #.# .#. .#. .#.", Z: "### ..# .#. #.. ###",
  "0": "### #.# #.# #.# ###", "1": ".#. ##. .#. .#. ###", "2": ".#. #.# ..# .#. ###",
  "3": "##. ..# .#. ..# ##.", "4": "#.# #.# ### ..# ..#", "5": "### #.. ##. ..# ##.",
  "6": ".## #.. ### #.# ###", "7": "### ..# .#. .#. .#.", "8": "### #.# ### #.# ###",
  "9": "### #.# ### ..# ##.",
  ".": "... ... ... ... .#.", ":": "... .#. ... .#. ...", "-": "... ... ### ... ...",
  "=": "... ### ... ### ...", "/": "..# ..# .#. #.. #..", "*": "... #.# .#. #.# ...",
  ">": "#.. .#. ..# .#. #..", "<": "..# .#. #.. .#. ..#",
  // 7-row glyphs hang one pixel above and below the line
  "§": ".## #.. .#. #.# .#. ..# ##.", "✓": "... ..# ..# #.# .#.", "•": "... ... .#. ... ...",
  "'": ".#. .#. ... ... ...", "(": ".#. #.. #.. #.. .#.", ")": ".#. ..# ..# ..# .#.",
  " ": "... ... ... ... ...",
};

const textW = (s: string, sc = 1) => ([...s].length * 4 - 1) * sc;

/** Path data for pixel text, top-left at (x, y); runs merged per row. */
function textD(s: string, x: number, y: number, sc = 1): string {
  let d = "";
  [...s].forEach((ch, i) => {
    const rows = (FONT[ch] ?? FONT[" "]).split(" ");
    const dy = rows.length > 5 ? -1 : 0;
    rows.forEach((row, r0) => {
      const r = r0 + dy;
      let c = 0;
      while (c < 3) {
        if (row[c] !== "#") { c++; continue; }
        let e = c;
        while (e < 3 && row[e] === "#") e++;
        d += `M${x + (i * 4 + c) * sc} ${y + r * sc}h${(e - c) * sc}v${sc}h${-(e - c) * sc}z`;
        c = e;
      }
    });
  });
  return d;
}

type Anchor = "start" | "middle" | "end";

const Tx: React.FC<{
  s: string; x: number; y: number; sc?: number; fill: string; anchor?: Anchor; className?: string;
}> = ({ s, x, y, sc = 1, fill, anchor = "start", className }) => {
  const w = textW(s, sc);
  const x0 = anchor === "middle" ? Math.round(x - w / 2) : anchor === "end" ? x - w : x;
  return <path d={textD(s, x0, y, sc)} fill={fill} className={className} />;
};

/** Engraved text: a light lip under dark letters */
const Carved: React.FC<{ s: string; x: number; y: number; sc?: number; anchor?: Anchor }> = (p) => (
  <>
    <Tx {...p} y={p.y + 1} fill="#efe6f7" />
    <Tx {...p} fill="#3a2458" />
  </>
);

/** ASCII pixel sprite → one path per colour */
function Sprite({ rows, pal, x, y, sc = 1 }: { rows: string[]; pal: Record<string, string>; x: number; y: number; sc?: number }) {
  const ds: Record<string, string> = {};
  rows.forEach((row, r) => {
    let c = 0;
    while (c < row.length) {
      const ch = row[c];
      if (!pal[ch]) { c++; continue; }
      let e = c;
      while (e < row.length && row[e] === ch) e++;
      ds[ch] = (ds[ch] ?? "") + `M${x + c * sc} ${y + r * sc}h${(e - c) * sc}v${sc}h${-(e - c) * sc}z`;
      c = e;
    }
  });
  return <>{Object.entries(ds).map(([ch, d]) => <path key={ch} d={d} fill={pal[ch]} />)}</>;
}

// ── palette ─────────────────────────────────────────────────────────────────
const INK = "#1e1433";
const GOLD = "#ffd36e";
const GREEN = "#5ef08a";
const RED = "#ff4d5e";
const PINK = "#ff7ae0";
const CYAN = "#6ef3ff";
const AMBER = "#ffd7a3";

const T = 1.5; // seconds per file at the gate (see gesetz.css)

// ── judges: brand-coloured faces in barrister wigs ──────────────────────────
const JUDGE = [
  "..WWWWWWW..",
  ".WwWWWWWwW.",
  "WWwFFFFFwWW",
  "WwFFFFFFFwW",
  "WWFFFFFFFWW",
  "WwFFFFFFFwW",
  "WWFFMMMFFWW",
  ".wWFFFFFWw.",
  "..RRRBRRR..",
  ".RRRBBBRRR.",
  "RRRRRBRRRRR",
];

const Judge: React.FC<{ cx: number; top: number; face: string; mouth: string; delay?: number }> = ({ cx, top, face, mouth, delay = 0 }) => {
  const x = cx - 11;
  const d = { animationDelay: `${delay}s` };
  return (
    <g className="gz-nod" style={d}>
      <Sprite rows={JUDGE} x={x} y={top} sc={2} pal={{ W: "#f4eef8", w: "#b9a2d4", F: face, M: mouth, R: "#120a22", B: "#fffaff" }} />
      <rect x={x + 5} y={top + 8} width={4} height={3} fill="#fffaff" />
      <rect x={x + 13} y={top + 8} width={4} height={3} fill="#fffaff" />
      <g className="gz-eyes" style={d}>
        <rect x={x + 6} y={top + 8} width={2} height={2} fill={INK} />
        <rect x={x + 14} y={top + 8} width={2} height={2} fill={INK} />
      </g>
    </g>
  );
};

const SIDE_JUDGES = [
  { cx: 115, name: "ESLINT", face: "#6b55e0", mouth: "#2a1a80" },
  { cx: 142, name: "VITEST", face: "#fcc72b", mouth: "#729b1b" },
  { cx: 228, name: "PHPSTAN", face: "#8892bf", mouth: "#3b3f6b" },
  { cx: 255, name: "TSC", face: "#3178c6", mouth: "#0f2f5a" },
];

// ── files on the walk ───────────────────────────────────────────────────────
const FILES: { ext: string; band: string; god?: boolean }[] = [
  { ext: "TS", band: "#3178c6" },
  { ext: "PHP", band: "#777bb3" },
  { ext: "TSX", band: "#2a9fbf" },
  { ext: "PHP", band: "#777bb3", god: true },
  { ext: "TS", band: "#3178c6" },
  { ext: "PHP", band: "#777bb3" },
];
const CODE = [PINK, CYAN, GOLD, "#b9a2d4", GREEN];

const FileSprite: React.FC<{ ext: string; band: string; god?: boolean; seed: number; delay: React.CSSProperties }> = ({
  ext, band, god, seed, delay,
}) => {
  const w = god ? 22 : 16;
  const h = god ? 34 : 22;
  const l = -w / 2, r = w / 2, b = 186, t = b - h;
  const lines: React.ReactNode[] = [];
  for (let i = 0, y = t + 15; y < b - (god ? 8 : 2); i++, y += god ? 2 : 3) {
    const indent = ((i + seed) % 3) * 2;
    const a = 2 + ((i * 5 + seed * 3) % 4);
    const c = 2 + ((i * 3 + seed) % 6);
    lines.push(
      <g key={i}>
        <rect x={l + 2 + indent} y={y} width={a} height={1} fill={CODE[(i + seed) % CODE.length]} />
        {l + 3 + indent + a + c <= r - 2 && <rect x={l + 3 + indent + a} y={y} width={c} height={1} fill="#9583ad" />}
      </g>,
    );
  }
  return (
    <>
      <rect x={l + 1} y={b + 1} width={w - 2} height={2} fill="#05030a" opacity={0.45} />
      <g className="gz-legs-a" style={delay}>
        <rect x={-4} y={b} width={2} height={3} fill={INK} />
        <rect x={2} y={b} width={2} height={3} fill={INK} />
      </g>
      <g className="gz-legs-b" style={delay}>
        <rect x={-6} y={b} width={2} height={2} fill={INK} />
        <rect x={-7} y={b + 2} width={2} height={1} fill={INK} />
        <rect x={4} y={b} width={2} height={2} fill={INK} />
        <rect x={5} y={b + 2} width={2} height={1} fill={INK} />
      </g>
      <path d={`M${l} ${t}H${r - 5}L${r} ${t + 5}V${b}H${l}Z`} fill={INK} />
      <path d={`M${l + 1} ${t + 1}H${r - 5.4}L${r - 1} ${t + 5.4}V${b - 1}H${l + 1}Z`} fill="#f4eef8" />
      <path d={`M${r - 5} ${t}V${t + 5}H${r}Z`} fill="#b9a2d4" />
      <rect x={l + 1} y={t + 6} width={w - 2} height={7} fill={band} />
      <Tx s={ext} x={0} y={t + 7} fill="#fffaff" anchor="middle" />
      {lines}
      {god && (
        <>
          <rect x={l + 1} y={b - 8} width={w - 2} height={7} fill="#e6dcee" />
          <Tx s="812" x={0} y={b - 7} fill={RED} anchor="middle" />
        </>
      )}
    </>
  );
};

// ── scene pieces ────────────────────────────────────────────────────────────
/** stepped pixel arch: [inset, drop] pairs from the side towards the top */
const ARCH = [[0, 10], [1, 6], [2, 4], [4, 2], [7, 1], [11, 0]] as const;
function archPath(x0: number, x1: number, top: number, bottom: number) {
  let d = `M${x0} ${bottom}`;
  for (const [i, dy] of ARCH) d += `V${top + dy}H${x0 + i}`;
  for (const [i, dy] of [...ARCH].reverse()) d += `H${x1 - i}V${top + dy}`;
  return d + `H${x1}V${bottom}Z`;
}

const RULES = ["§1 <=400 LINES", "§2 NO ANY", "§3 NO CONSOLE", "§4 NEEDS .TEST", "§5 NO SECRETS", "§6 NO LEGACY"];

const Tablet: React.FC = () => (
  <g>
    <rect x={18} y={116} width={82} height={10} fill="#3a2458" />
    <rect x={18} y={116} width={82} height={1} fill="#8e7aa8" />
    <rect x={20} y={119} width={78} height={1} fill="#2b1a44" />
    <path d={archPath(22, 59, 18, 116) + archPath(59, 96, 18, 116)} fill={INK} />
    <path d={archPath(23, 59, 19, 116) + archPath(59, 95, 19, 116)} fill="#b9a2d4" />
    <path d={archPath(25, 59, 21, 116) + archPath(59, 93, 21, 116)} fill="#c9b6e0" />
    <rect x={58} y={26} width={2} height={90} fill="#8e7aa8" />
    <path d="M26 64h1v3h1v4h-1v-3h-1z M90 100h1v2h1v3h-1v-2h-1z M70 22h2v1h-2z M33 112h3v1h-3z" fill="#8e7aa8" />
    {[38, 76].map((x) => (
      <g key={x}>
        <Sprite rows={BIG_SECTION} pal={{ "#": "#efe6f7" }} x={x} y={24} />
        <Sprite rows={BIG_SECTION} pal={{ "#": "#3a2458" }} x={x} y={23} />
      </g>
    ))}
    <Carved s="GESETZ" x={59} y={36} sc={2} anchor="middle" />
    <rect x={27} y={49} width={64} height={1} fill="#8e7aa8" />
    <rect x={27} y={50} width={64} height={1} fill="#efe6f7" />
    {RULES.map((rule, i) => {
      const y = 54 + i * 8;
      return (
        <g key={rule}>
          <Carved s={rule} x={27} y={y} />
          <rect x={86} y={y} width={5} height={5} fill={INK} />
          <rect x={87} y={y + 1} width={3} height={3} fill="#4a3a60" />
          <rect x={87} y={y + 1} width={3} height={3} fill={GREEN} className="gz-lamp-g" style={{ animationDelay: `${0.04 * i}s` }} />
          {i === 0 && <rect x={87} y={y + 1} width={3} height={3} fill={RED} className="gz-red" />}
        </g>
      );
    })}
    <rect x={27} y={103} width={64} height={1} fill="#8e7aa8" />
    <Tx s="GESETZ.CONFIG.TS" x={59} y={107} fill="#6a5884" anchor="middle" />
  </g>
);

const SCORES: { label: string; v: string; n: number; note?: string; noteC?: string }[] = [
  { label: "STRICTNESS", v: "9.0", n: 9, note: "2W", noteC: AMBER },
  { label: "STRUCTURE", v: "7.5", n: 7.5, note: "1E", noteC: RED },
  { label: "CLEANUP", v: "10.0", n: 10 },
  { label: "SECURITY", v: "9.5", n: 9.5 },
];
const TICKER = "ALL CATEGORIES ABOVE THRESHOLD • GESETZ CHECK --FORMAT=JSON • ";

const Report: React.FC = () => {
  const tw = textW(TICKER) + 1;
  return (
    <g>
      {/* Win98 window */}
      <rect x={272} y={10} width={92} height={116} fill={INK} />
      <rect x={272} y={10} width={91} height={115} fill="#fffaff" />
      <rect x={273} y={11} width={90} height={114} fill="#9583ad" />
      <rect x={273} y={11} width={89} height={113} fill="#e6dcee" />
      <rect x={276} y={14} width={84} height={10} fill="url(#gz-title)" />
      <Tx s="REPORT" x={278} y={16.5} fill="#fffaff" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={339 + i * 7} y={15} width={6} height={7} fill="#fffaff" />
          <rect x={340 + i * 7} y={16} width={6} height={7} fill={INK} />
          <rect x={340 + i * 7} y={16} width={5} height={6} fill="#e6dcee" />
        </g>
      ))}
      <rect x={341} y={20} width={3} height={1} fill={INK} />
      <rect x={348} y={17} width={3} height={3} fill="none" stroke={INK} strokeWidth={0.8} />
      <path d="M355 17h1v1h1v-1h1v1h-1v1h1v1h-1v-1h-1v1h-1v-1h1v-1h-1z" fill={INK} />
      {/* LED panel */}
      <rect x={276} y={26} width={84} height={95} fill="#9583ad" />
      <rect x={277} y={27} width={83} height={94} fill="#fffaff" />
      <rect x={277} y={27} width={82} height={93} fill="#120a22" />
      {SCORES.map((s, i) => {
        const y = 31 + i * 14;
        const good = s.n >= 9;
        return (
          <g key={s.label}>
            {s.label === "STRUCTURE" && <rect x={279} y={y - 2} width={79} height={14} fill={RED} opacity={0.3} className="gz-blink" />}
            <Tx s={s.label} x={281} y={y} fill={AMBER} />
            {s.note && <Tx s={s.note} x={281 + textW(s.label) + 4} y={y} fill={s.noteC!} />}
            <Tx s={s.v} x={356} y={y} fill={good ? GREEN : GOLD} anchor="end" />
            {Array.from({ length: 10 }, (_, k) => {
              const lit = k + 1 <= s.n ? 1 : k < s.n ? 0.5 : 0;
              return (
                <rect key={k} x={283 + k * 7} y={y + 7} width={6} height={3}
                  fill={lit === 0 ? "#2b1a44" : good ? GREEN : GOLD} opacity={lit === 0.5 ? 0.4 : 1} />
              );
            })}
          </g>
        );
      })}
      <rect x={281} y={88} width={75} height={1} fill="#3a2458" />
      <rect x={285} y={94} width={5} height={5} fill={GREEN} />
      <rect x={346} y={94} width={5} height={5} fill={GREEN} />
      <rect x={286} y={95} width={2} height={1} fill="#e8ffef" />
      <rect x={347} y={95} width={2} height={1} fill="#e8ffef" />
      <Sprite rows={CHECK} pal={{ "#": GREEN }} x={296} y={94} sc={2} />
      <Tx s="PASS" x={322} y={92} sc={2} fill={GREEN} anchor="middle" />
      {/* ticker */}
      <rect x={279} y={106} width={79} height={11} fill={INK} />
      <g clipPath="url(#gz-tick)">
        <g className="gz-ticker" style={{ ["--gz-tw" as string]: `${-tw}px` } as React.CSSProperties}>
          <Tx s={TICKER + TICKER} x={281} y={109} fill={CYAN} />
        </g>
      </g>
    </g>
  );
};

const Bench: React.FC<{ x0: number; x1: number; top: number }> = ({ x0, x1, top }) => (
  <g>
    <rect x={x0} y={top + 4} width={x1 - x0} height={124 - top - 4} fill="#6b3a6e" />
    <rect x={x0} y={top + 4} width={1} height={124 - top - 4} fill="#a0629a" />
    <rect x={x1 - 1} y={top + 4} width={1} height={124 - top - 4} fill="#3a1a44" />
    <rect x={x0 - 2} y={top} width={x1 - x0 + 4} height={4} fill="#a0629a" />
    <rect x={x0 - 2} y={top} width={x1 - x0 + 4} height={1} fill="#d9a0d0" />
    <rect x={x0 - 2} y={top + 4} width={x1 - x0 + 4} height={1} fill="#3a1a44" />
  </g>
);

/** sunken wood panel (a Win98 bevel, in mahogany) */
const Panel: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill="#3a1a44" />
    <rect x={x + 1} y={y + 1} width={w - 1} height={h - 1} fill="#a0629a" />
    <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} fill="#5c3060" />
  </g>
);

const Nameplate: React.FC<{ cx: number; y: number; name: string }> = ({ cx, y, name }) => {
  const w = Math.max(textW(name) + 4, 15);
  const x = Math.round(cx - w / 2);
  return (
    <g>
      <rect x={x} y={y} width={w} height={9} fill="#8a5a1e" />
      <rect x={x} y={y} width={w - 1} height={8} fill={GOLD} />
      <Tx s={name} x={cx} y={y + 2} fill={INK} anchor="middle" />
    </g>
  );
};

const BIG_SECTION = [
  ".###.",
  "#...#",
  "#....",
  ".###.",
  "#...#",
  ".###.",
  "....#",
  "#...#",
  ".###.",
];

/** a proper tick (the 3×5 one reads as a J) */
const CHECK = ["....#", "...#.", "#.#..", ".#..."];

const HORIZON = [126, 129, 133, 139, 147, 158, 172, 190];

// ── the art ─────────────────────────────────────────────────────────────────
export const GesetzArt: React.FC<ArtProps> = ({ active }) => (
  <div
    className={`gz-root${active ? " gz-on" : ""}`}
    role="img"
    aria-label="Gesetz as a pixel courtroom: source files walk through a CHECK gate before a bench of ESLint, Vitest, PHPStan and tsc judges; a file over 400 lines breaks §1 and drops through a trapdoor, while the report board scores each category and shows PASS"
  >
    <svg key={active ? "on" : "still"} viewBox="0 0 384 192" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" aria-hidden="true">
      <defs>
        <linearGradient id="gz-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#170a2e" />
          <stop offset="1" stopColor="#3d1466" />
        </linearGradient>
        <linearGradient id="gz-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a1260" />
          <stop offset="1" stopColor="#120a22" />
        </linearGradient>
        <linearGradient id="gz-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b1055" />
          <stop offset="0.6" stopColor="#7a2fc0" />
          <stop offset="1" stopColor="#f0486c" />
        </linearGradient>
        <linearGradient id="gz-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe9a0" />
          <stop offset="0.5" stopColor="#ffb36e" />
          <stop offset="1" stopColor="#ff5fa8" />
        </linearGradient>
        <linearGradient id="gz-title" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2b1055" />
          <stop offset="0.45" stopColor="#7a2fc0" />
          <stop offset="0.8" stopColor="#d4418e" />
          <stop offset="1" stopColor="#f0486c" />
        </linearGradient>
        <pattern id="gz-para" width="20" height="18" patternUnits="userSpaceOnUse">
          <path d={textD("§", 3, 3)} fill={PINK} opacity="0.1" />
          <path d={textD("§", 13, 12)} fill={PINK} opacity="0.05" />
        </pattern>
        <clipPath id="gz-window"><path d={archPath(148, 222, 6, 56)} /></clipPath>
        <clipPath id="gz-floorclip"><rect x="0" y="124" width="384" height="68" /></clipPath>
        <clipPath id="gz-pit"><rect x="0" y="0" width="384" height="187" /></clipPath>
        <clipPath id="gz-tick"><rect x="280" y="107" width="77" height="9" /></clipPath>
      </defs>

      {/* wall + § wallpaper */}
      <rect width="384" height="124" fill="url(#gz-wall)" />
      <rect width="384" height="124" fill="url(#gz-para)" />
      {[4, 366].map((x) => (
        <g key={x}>
          <rect x={x - 2} y={4} width={18} height={4} fill="#5b2a86" />
          <rect x={x - 2} y={4} width={18} height={1} fill="#8f5fc0" />
          <rect x={x} y={8} width={14} height={110} fill="#2b1055" />
          {[3, 7, 11].map((f) => <rect key={f} x={x + f} y={10} width={1} height={106} fill="#4a2380" />)}
          <rect x={x - 2} y={118} width={18} height={6} fill="#5b2a86" />
        </g>
      ))}

      {/* arched window: synthwave sunset, a halo behind the presiding judge */}
      <path d={archPath(146, 224, 4, 58)} fill="#120a22" />
      <g clipPath="url(#gz-window)">
        <rect x={148} y={6} width={74} height={52} fill="url(#gz-sky)" />
        <circle cx={185} cy={40} r={22} fill="url(#gz-sun)" shapeRendering="geometricPrecision" />
        {[42, 46, 49, 52, 54].map((y, i) => <rect key={y} x={160} y={y} width={50} height={1 + i * 0.5} fill="#c43a8a" />)}
        {[[156, 14], [214, 20], [160, 28], [209, 10], [152, 40]].map(([x, y]) => <rect key={x} x={x} y={y} width={1} height={1} fill="#ffd7f4" />)}
      </g>
      <rect x={148} y={30} width={74} height={1} fill="#120a22" opacity={0.55} />

      {/* floor: neon perspective grid */}
      <rect y={124} width={384} height={68} fill="url(#gz-floor)" />
      <g clipPath="url(#gz-floorclip)" stroke={PINK} strokeWidth={1} shapeRendering="geometricPrecision">
        {Array.from({ length: 17 }, (_, i) => i - 8).map((k) => (
          <line key={k} x1={185} y1={100} x2={185 + k * 52} y2={192} opacity={0.28} />
        ))}
        {HORIZON.map((y, i) => <line key={y} x1={0} y1={y + 0.5} x2={384} y2={y + 0.5} opacity={0.12 + i * 0.035} />)}
      </g>
      <rect y={124} width={384} height={1} fill={PINK} opacity={0.6} />

      <Tablet />
      <Report />

      {/* chairs */}
      <path d="M171 56V30h2v-2h2v-2h20v2h2v2h2v26z" fill="#4a1d5e" />
      <path d="M174 56V31h2v-2h18v2h2v25z" fill="#5f2a78" />
      <rect x={176} y={31} width={18} height={1} fill={GOLD} opacity={0.7} />
      {SIDE_JUDGES.map((j) => (
        <g key={j.name}>
          <rect x={j.cx - 12} y={52} width={24} height={28} fill="#3a1850" />
          <rect x={j.cx - 11} y={51} width={22} height={1} fill="#6a3a8a" />
        </g>
      ))}

      {/* scales of justice crest, silhouetted on the sun */}
      <rect x={184} y={11} width={2} height={15} fill="#b8862a" />
      <rect x={181} y={24} width={8} height={2} fill="#b8862a" />
      <rect x={184} y={9} width={2} height={2} fill={GOLD} />
      <g className="gz-scales">
        <rect x={175} y={12} width={20} height={1} fill={GOLD} />
        <rect x={176} y={13} width={1} height={5} fill={GOLD} />
        <rect x={193} y={13} width={1} height={5} fill={GOLD} />
        <rect x={173} y={18} width={7} height={2} fill={GOLD} />
        <rect x={190} y={18} width={7} height={2} fill={GOLD} />
      </g>

      {/* the bench: tool judges either side, Gesetz presiding with the gavel */}
      {SIDE_JUDGES.map((j, i) => (
        <Judge key={j.name} cx={j.cx} top={58} face={j.face} mouth={j.mouth} delay={-0.03 * i} />
      ))}
      <Judge cx={185} top={33} face={PINK} mouth="#7a1f5c" />
      <rect x={194} y={48} width={5} height={4} fill="#120a22" />
      <rect x={198} y={47} width={3} height={3} fill={PINK} />
      <rect x={207} y={51} width={10} height={3} fill="#3a1a24" />
      <rect x={207} y={51} width={10} height={1} fill="#8a4b2b" />
      <g transform="translate(199 48.5)">
        <g className="gz-gavel">
          <rect x={0} y={-1} width={12} height={2} fill="#c98a4b" />
          <rect x={10} y={-5} width={6} height={10} fill="#8a4b2b" />
          <rect x={10} y={-5} width={6} height={1} fill="#c98a4b" />
          <rect x={11} y={-3} width={4} height={1} fill={GOLD} />
          <rect x={11} y={2} width={4} height={1} fill={GOLD} />
        </g>
      </g>
      <g className="gz-spark" fill={GOLD}>
        <rect x={205} y={46} width={1} height={3} />
        <rect x={219} y={46} width={1} height={3} />
        <rect x={203} y={50} width={2} height={1} />
        <rect x={220} y={50} width={2} height={1} />
        <rect x={212} y={41} width={1} height={2} />
      </g>

      <Bench x0={102} x1={156} top={78} />
      <Bench x0={214} x1={268} top={78} />
      <Bench x0={158} x1={212} top={54} />
      {SIDE_JUDGES.map((j) => (
        <g key={j.name}>
          <Panel x={j.cx - 12} y={86} w={24} h={32} />
          <Nameplate cx={j.cx} y={89} name={j.name} />
        </g>
      ))}
      <Panel x={164} y={62} w={42} h={56} />
      <rect x={174} y={66} width={22} height={28} fill="#8a5a1e" />
      <rect x={175} y={67} width={20} height={26} fill={GOLD} />
      <rect x={176} y={68} width={18} height={24} fill="#c9962e" />
      <Sprite rows={BIG_SECTION} pal={{ "#": "#6a3f10" }} x={181} y={72} sc={2} />
      <Sprite rows={BIG_SECTION} pal={{ "#": "#fff1b8" }} x={180} y={71} sc={2} />
      <Nameplate cx={185} y={100} name="GESETZ" />

      {/* CHECK gate */}
      <rect x={166} y={134} width={5} height={54} fill="#2b1a44" />
      <rect x={199} y={134} width={5} height={54} fill="#2b1a44" />
      <rect x={166} y={134} width={1} height={54} fill="#8e7aa8" />
      <rect x={199} y={134} width={1} height={54} fill="#8e7aa8" />
      <rect x={164} y={127} width={42} height={8} fill="#3a2a5a" />
      <rect x={164} y={127} width={42} height={1} fill="#b9a2d4" />
      <Tx s="CHECK" x={185} y={129} fill={CYAN} anchor="middle" />
      <rect x={180} y={121} width={10} height={6} fill="#120a22" />
      <rect x={181} y={122} width={8} height={4} fill="#3a2a40" />
      <rect x={181} y={122} width={8} height={4} fill={GREEN} className="gz-lamp-g" />
      <rect x={181} y={122} width={8} height={4} fill={RED} className="gz-red" />
      <rect x={182} y={122} width={2} height={1} fill="#fff" opacity={0.7} />
      {/* trapdoor */}
      <rect x={173} y={186} width={24} height={3} fill="#05030a" />
      <rect x={173} y={186} width={12} height={2} fill="#5a4870" className="gz-trap-l" />
      <rect x={185} y={186} width={12} height={2} fill="#5a4870" className="gz-trap-r" />

      {/* the files */}
      {FILES.map((f, i) => {
        const delay = { animationDelay: `${-i * T}s` };
        const file = (
          <g key={i} className={`gz-file${f.god ? " gz-god" : ""}`} style={delay}>
            <FileSprite {...f} seed={i} delay={delay} />
            {f.god ? (
              <>
                <g className="gz-stamp" style={delay}>
                  <g transform="rotate(-12 0 171)">
                    <rect x={-10} y={165} width={20} height={11} fill={RED} />
                    <rect x={-9} y={166} width={18} height={9} fill="#fff0f2" />
                    <Tx s="§1" x={0} y={168} fill={RED} anchor="middle" />
                  </g>
                </g>
                <g className="gz-stamp" style={delay}>
                  <rect x={-16} y={140} width={32} height={9} fill={RED} />
                  <rect x={-1} y={149} width={3} height={2} fill={RED} />
                  <Tx s="812>400" x={0} y={142} fill="#fffaff" anchor="middle" />
                </g>
                <rect x={13} y={156} width={2} height={3} fill={CYAN} className="gz-sweat" />
              </>
            ) : (
              <g className="gz-stamp" style={delay}>
                <rect x={3} y={158} width={9} height={9} fill={INK} />
                <rect x={4} y={159} width={7} height={7} fill={GREEN} />
                <Sprite rows={CHECK} pal={{ "#": INK }} x={5} y={160} />
              </g>
            )}
          </g>
        );
        return f.god ? <g key={i} clipPath="url(#gz-pit)">{file}</g> : file;
      })}

      {/* scan beam */}
      <g className="gz-scan">
        <rect x={171} y={140} width={28} height={1} fill={PINK} />
        <rect x={171} y={141} width={28} height={2} fill={PINK} opacity={0.3} />
      </g>
    </svg>
  </div>
);
