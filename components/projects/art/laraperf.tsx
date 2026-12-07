// Laraperf: a Retro OS "performance monitor" for an N+1 hunt.
//
// Still frame: the query waterfall of `GET /posts` shows one `posts` query and
// a staircase of ten identical red `comments` queries (the N+1), the meter's
// needle sits in the red, and the agent's terminal holds the JSON that
// `perf:query --n1=3` printed. While active, one 10s cycle plays: the agent
// patches `Post::with('comments')`, the ten red bars get sucked into a single
// green eager-loaded bar, the needle swings to green, it re-checks and runs
// `perf:explain`, the robot jumps for joy; then a new `perf:watch` session
// recaptures the old request and the cycle ends exactly on the still frame.
// Everything is SVG + CSS keyframes (transform/opacity only). When `active`
// turns off the current cycle finishes, then the animation is removed.
import React, { useEffect, useMemo, useRef, useState } from "react";
import type { ArtProps } from "./kit";

const DUR = 10; // seconds per cycle
const N = 10; // repeated comment queries

// palette
const FACE = "#e6dcee";
const FACE2 = "#d9cde5";
const LIGHT = "#fffaff";
const SHADOW = "#9583ad";
const INK = "#1e1433";
const INK_SOFT = "#5a4870";
const CRT = "#05120d";
const PHOS = "#4dffb0";
const PHOS_DIM = "#1d7a54";
const RED = "#ff3b5c";
const RED_HI = "#ff9aab";
const GREEN = "#12c98a";
const GREEN_HI = "#9dffd6";
const AMBER = "#ffd7a3";
const BRAND = "#059669";
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
const SANS = "'Outfit', 'Inter', system-ui, sans-serif";
const FS = 5.6; // terminal / CRT font size
const CW = FS * 0.6; // mono char width

type Stop = [number, string];

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Opacity stops for an element visible during the given [start, end] % intervals. */
function vis(intervals: [number, number][], f = 1.2): Stop[] {
  const s: Stop[] = [];
  let at0 = false;
  let at100 = false;
  for (const [a, b] of intervals) {
    if (a <= 0) at0 = true;
    else s.push([a, "opacity:0"], [Math.min(a + f, b), "opacity:1"]);
    if (b >= 100) at100 = true;
    else s.push([Math.max(b - f, a + f), "opacity:1"], [b, "opacity:0"]);
  }
  s.unshift([0, `opacity:${at0 ? 1 : 0}`]);
  s.push([100, `opacity:${at100 ? 1 : 0}`]);
  return s;
}

const PIX = [
  "............",
  ".....oo.....",
  ".oooooooooo.",
  ".ohhhhhhhhso",
  ".ohvvvvvvvso",
  ".ohvvvvvvvso",
  ".ohhhhhhhhso",
  ".oooooooooo.",
  "....osso....",
  "..oooooooo..",
  ".ohhgggggso.",
  "oohggggggsoo",
  "oohggggggsoo",
  ".ohggggggso.",
  "..oooooooo..",
  "..oo....oo..",
];
const PIX_COL: Record<string, string> = { o: INK, h: LIGHT, g: FACE2, s: SHADOW, v: "#120b22" };

export const LaraperfArt: React.FC<ArtProps> = ({ active, aspect }) => {
  const compact = aspect < 1.9;
  const g = compact ? "c" : "w";
  const W = compact ? 320 : 384;
  const H = Math.round(W / aspect);

  // ── layout ──────────────────────────────────────────────────────────────
  const RW = 124;
  const L = { x: 4, y: 21, w: W - RW - 12, h: H - 25 };
  const Rx = W - RW - 4;
  const rowH = compact ? 10 : 11;
  const labelW = compact ? 70 : 104;
  const rowsY = L.y + 17;
  const rowY = (i: number) => rowsY + i * rowH;
  const bx0 = L.x + 6 + labelW + 2;
  const bw = L.x + L.w - 12 - bx0;
  const barH = rowH - 4;
  const xs = [bx0 + 2, ...Array.from({ length: N }, (_, k) => bx0 + bw * 0.14 + k * bw * 0.078)];
  const ws = [bw * 0.1, ...Array.from({ length: N }, () => bw * 0.066)];
  const greenW = bw * 0.12;
  const axisY = rowY(N + 1) + 1;
  const badgeY = L.y + L.h - 13;

  const gTop = L.y;
  const gH = compact ? 70 : 74;
  const cx = Rx + RW / 2;
  const gr = 33;
  const cy = gTop + 11 + 4 + gr;
  const tTop = gTop + gH + 4;
  const tH = H - 4 - tTop;
  const ls = compact ? 6.9 : 7.6;
  const ty0 = tTop + 19;
  const tx = Rx + 5;
  const P = 1.5;
  const robX = Rx + RW - 5 - 12 * P;
  const robY = H - 7 - 16 * P;

  // ── timeline (percent of the 10s cycle) ─────────────────────────────────
  const collapseAt = (i: number) => 17 + (i - 2) * 1; // rows 2..N
  // rows are drawn in just as the capture sweep (66% → 92%) passes their end
  const appearAt = (i: number) => 66 + (26 * (xs[i] + ws[i] - bx0 + 2)) / (bw + 4);
  const typing: Record<string, [number, number, number, number]> = {
    // [start, end, chars, terminal line]
    fix: [8, 15, 24, 5],
    requery: [31, 33.5, 27, 6],
    explain: [40, 44, 22, 8],
    query: [91.5, 93, 27, 0],
  };

  const css = useMemo(() => {
    const rules: string[] = [];
    const kf = (name: string, stops: Stop[], timing = "") => {
      const body = stops.map(([p, d]) => `${r2(p)}%{${d}}`).join("");
      rules.push(
        `@keyframes lp-${g}-${name}{${body}}`,
        `.lp-run.lp-g-${g} .lp-a-${name}{animation:lp-${g}-${name} ${DUR}s ${timing || "ease-in-out"} infinite}`,
      );
    };
    kf("master", [[0, "opacity:0"], [100, "opacity:0"]], "linear");

    // rows
    for (let i = 0; i <= N; i++) {
      const A = appearAt(i);
      const app: Stop[] = [
        [A, "opacity:0;transform:scaleX(0)"],
        [A + 0.8, "opacity:1;transform:scaleX(1)"],
        [100, "opacity:1;transform:scaleX(1)"],
      ];
      if (i === 0) {
        kf(`bar${i}`, [[0, "opacity:1;transform:scaleX(1)"], [60, "opacity:1;transform:scaleX(1)"], [62, "opacity:0;transform:scaleX(1)"], [64, "opacity:0;transform:scaleX(0)"], ...app]);
        kf(`lbl${i}`, vis([[0, 62], [A, 100]], 0.8));
      } else if (i === 1) {
        kf(`bar${i}`, [[0, "opacity:1;transform:scaleX(1)"], [24, "opacity:1;transform:scaleX(1)"], [27, "opacity:0;transform:scaleX(1)"], [64, "opacity:0;transform:scaleX(0)"], ...app]);
        kf(`lbl${i}`, vis([[0, 26], [A, 100]], 0.8));
      } else {
        const S = collapseAt(i);
        const dx = r2(xs[1] - xs[i]);
        const dy = r2(-(i - 1) * rowH);
        kf(
          `bar${i}`,
          [
            [0, "opacity:1;transform:translate(0,0) scaleX(1)"],
            [S, "opacity:1;transform:translate(0,0) scaleX(1)"],
            [S + 4, `opacity:0;transform:translate(${dx}px,${dy}px) scaleX(0.6)`],
            [64, `opacity:0;transform:translate(${dx}px,${dy}px) scaleX(0.6)`],
            [64.1, "opacity:0;transform:translate(0,0) scaleX(0)"],
            [A, "opacity:0;transform:translate(0,0) scaleX(0)"],
            [A + 0.8, "opacity:1;transform:translate(0,0) scaleX(1)"],
            [100, "opacity:1;transform:translate(0,0) scaleX(1)"],
          ],
          "cubic-bezier(.55,0,.75,.3)",
        );
        kf(`lbl${i}`, vis([[0, S + 3], [A, 100]], 0.8));
      }
    }
    kf("green", [[0, "opacity:0;transform:scaleX(0)"], [24, "opacity:0;transform:scaleX(0)"], [28, "opacity:1;transform:scaleX(1)"], [60, "opacity:1;transform:scaleX(1)"], [62, "opacity:0;transform:scaleX(1)"], [100, "opacity:0;transform:scaleX(0)"]]);
    kf("glbl", vis([[25, 61]]));
    kf("ghost", [[0, "opacity:0"], [29, "opacity:0"], [31, "opacity:1"], [48, "opacity:.6"], [60, "opacity:.35"], [62, "opacity:0"], [100, "opacity:0"]]);
    kf("flash", [[0, "opacity:0"], [24, "opacity:0"], [26, "opacity:.55"], [32, "opacity:0"], [100, "opacity:0"]]);
    kf("sweep", [[0, "opacity:0;transform:translateX(0)"], [65.5, "opacity:0;transform:translateX(0)"], [66, "opacity:1;transform:translateX(0)"], [92, `opacity:1;transform:translateX(${r2(bw + 4)}px)`], [93, `opacity:0;transform:translateX(${r2(bw + 4)}px)`], [100, `opacity:0;transform:translateX(${r2(bw + 4)}px)`]], "linear");

    // counters, badges, LCD
    kf("red", vis([[0, 26], [91, 100]]));
    kf("grn", vis([[26, 61]]));
    kf("cap", vis([[63, 91]]));

    // needle: trembling in the red, swings to green with overshoot, recapture climbs back
    const nd = (d: number) => `transform:rotate(${d}deg)`;
    kf("needle", [
      [0, nd(58)], [3, nd(62)], [6, nd(55)], [9, nd(61)], [12, nd(56)], [15, nd(60)], [19, nd(58)],
      [23, nd(-62)], [25.5, nd(-84)], [27.5, nd(-71)], [29.5, nd(-78)], [31.5, nd(-75)],
      [45, nd(-77)], [60, nd(-76)], [63.5, nd(-90)], [66, nd(-90)],
      [69, nd(-64)], [72, nd(-50)], [75, nd(-22)], [78, nd(-8)], [81, nd(14)], [84, nd(26)], [87, nd(42)], [90, nd(54)], [92, nd(64)], [95, nd(55)], [100, nd(58)],
    ]);

    // terminal
    kf("t-query", vis([[0, 62], [91.5, 100]], 0.3));
    kf("t-watch", vis([[63, 91]], 0.6));
    kf("t-rec", vis([[64.5, 91]], 0.6));
    for (let k = 0; k < 4; k++) kf(`t-json${k}`, vis([[0, 62], [93.5 + k * 1.2, 100]], 0.3));
    kf("t-cursor", vis([[0, 8]], 0.3));
    kf("t-fix", vis([[8, 62]], 0.3));
    kf("t-requery", vis([[31, 62]], 0.3));
    kf("t-ok", vis([[34.5, 62]], 0.3));
    kf("t-explain", vis([[40, 62]], 0.3));
    kf("t-plan", vis([[46, 62]], 0.3));
    const sc = (k: number) => `transform:translateY(${r2(-k * ls)}px)`;
    kf("tscroll", [[0, sc(0)], [39.9, sc(0)], [40, sc(1)], [45.9, sc(1)], [46, sc(2)], [62, sc(2)], [62.1, sc(0)], [100, sc(0)]], "linear");
    for (const [name, [a, b, chars]] of Object.entries(typing)) {
      const w = r2(chars * CW + 2);
      kf(
        `cover-${name}`,
        [[0, "opacity:0;transform:translateX(0)"], [a - 0.05, "opacity:0;transform:translateX(0)"], [a, "opacity:1;transform:translateX(0)"], [b, `opacity:1;transform:translateX(${w}px)`], [b + 0.05, `opacity:0;transform:translateX(${w}px)`], [100, `opacity:0;transform:translateX(${w}px)`]],
        "linear",
      );
    }

    // toolbar buttons
    kf("b-watch", vis([[63, 91]], 0.3));
    kf("b-query", vis([[0, 8], [31, 36], [91.5, 100]], 0.3));
    kf("b-explain", vis([[40, 47]], 0.3));
    kf("rec", [[0, "opacity:1"], [5, "opacity:.15"], [10, "opacity:1"], [15, "opacity:.15"], [20, "opacity:1"], [65, "opacity:1"], [70, "opacity:.15"], [75, "opacity:1"], [80, "opacity:.15"], [85, "opacity:1"], [90, "opacity:.15"], [95, "opacity:1"], [100, "opacity:1"]], "steps(1)");

    // robot
    kf("eyes", [[0, "transform:translate(0,0)"], [2, `transform:translate(${-P}px,0)`], [4, "transform:translate(0,0)"], [6, `transform:translate(${-P}px,0)`], [8, "transform:translate(0,0)"], [9, `transform:translate(0,${P}px)`], [15, `transform:translate(0,${P}px)`], [16, "transform:translate(0,0)"], [100, "transform:translate(0,0)"]], "steps(1)");
    kf("r-normal", vis([[0, 33], [61, 100]], 0.2));
    kf("r-happy", vis([[33, 61]], 0.2));
    kf("r-red", vis([[0, 27], [91, 100]]));
    kf("r-grn", vis([[27, 63]]));
    kf("r-amb", vis([[63, 91]]));
    kf("jump", [[0, "transform:translateY(0)"], [31, "transform:translateY(0)"], [32.5, "transform:translateY(-5px)"], [34, "transform:translateY(0)"], [35, "transform:translateY(-2px)"], [36, "transform:translateY(0)"], [100, "transform:translateY(0)"]]);
    return rules.join("\n");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g, bw, rowH]);

  // ── run control: start on active, finish the current cycle when inactive ─
  const [run, setRun] = useState(false);
  const activeRef = useRef(active);
  activeRef.current = active;
  useEffect(() => {
    if (active) setRun(true);
  }, [active]);
  const onIter = (e: React.AnimationEvent) => {
    if (e.animationName.endsWith("-master") && !activeRef.current) setRun(false);
  };

  // helpers
  const A = (name: string, base: React.CSSProperties = {}) => ({ className: `lp-a-${name}`, style: base });
  const op = (on: boolean): React.CSSProperties => ({ opacity: on ? 1 : 0 });
  const barBox: React.CSSProperties = { transformBox: "fill-box", transformOrigin: "0 50%" };
  const line = (k: number) => r2(ty0 + k * ls);
  const T = (props: React.SVGProps<SVGTextElement>) => <text fontFamily={MONO} fontSize={FS} {...props} />;

  const pt = (deg: number, r: number) => {
    const a = (deg * Math.PI) / 180;
    return [r2(cx + r * Math.sin(a)), r2(cy - r * Math.cos(a))] as const;
  };
  const arc = (a: number, b: number, r: number) => {
    const [x1, y1] = pt(a, r);
    const [x2, y2] = pt(b, r);
    return `M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}`;
  };

  const bevelOut = (x: number, y: number, w: number, h: number) => (
    <>
      <rect x={x} y={y} width={w} height={h} fill={FACE} />
      <path d={`M${x + 0.5} ${y + h}V${y + 0.5}H${x + w}`} stroke={LIGHT} fill="none" />
      <path d={`M${x} ${y + h - 0.5}H${x + w - 0.5}V${y}`} stroke={INK} fill="none" />
      <path d={`M${x + 1} ${y + h - 1.5}H${x + w - 1.5}V${y + 1}`} stroke={SHADOW} fill="none" />
    </>
  );
  const sunken = (x: number, y: number, w: number, h: number, fill: string) => (
    <>
      <rect x={x} y={y} width={w} height={h} fill={fill} />
      <path d={`M${x + 0.5} ${y + h}V${y + 0.5}H${x + w}`} stroke={SHADOW} fill="none" />
      <path d={`M${x + 1.5} ${y + h - 1}V${y + 1.5}H${x + w - 1}`} stroke={INK} fill="none" />
      <path d={`M${x} ${y + h - 0.5}H${x + w - 0.5}V${y}`} stroke={LIGHT} fill="none" />
    </>
  );
  const miniWin = (x: number, y: number, w: number, h: number, title: string) => (
    <>
      {bevelOut(x, y, w, h)}
      <rect x={x + 2} y={y + 2} width={w - 4} height={9} fill={`url(#lp-title-${g})`} />
      <text x={x + 5} y={y + 8.8} fontFamily={SANS} fontWeight={700} fontSize={6.4} fill={LIGHT}>
        {title}
      </text>
      <rect x={x + w - 10} y={y + 3} width={7} height={7} fill={FACE} stroke={INK} strokeWidth={0.5} />
      <path d={`M${x + w - 8.5} ${y + 4.5}l4 4m0 -4l-4 4`} stroke={INK} strokeWidth={0.9} />
    </>
  );

  // toolbar buttons
  const btns: { label: string; anim?: string; w: number }[] = [
    { label: "watch", anim: "b-watch", w: 29 },
    { label: "query", anim: "b-query", w: 29 },
    { label: "explain", anim: "b-explain", w: 36 },
    { label: "stop", w: 24 },
  ];
  let bx = compact ? 60 : 64;
  const btnEls = btns.map((b) => {
    const x = bx;
    bx += b.w + 2;
    return (
      <g key={b.label}>
        {bevelOut(x, 3, b.w, 12)}
        <text x={x + b.w / 2} y={11.6} textAnchor="middle" fontFamily={MONO} fontSize={6} fill={INK}>
          {b.label}
        </text>
        {b.anim && (
          <g {...A(b.anim, op(b.anim === "b-query"))}>
            {sunken(x, 3, b.w, 12, FACE2)}
            <text x={x + b.w / 2 + 0.6} y={12.2} textAnchor="middle" fontFamily={MONO} fontSize={6} fontWeight={700} fill={BRAND}>
              {b.label}
            </text>
          </g>
        )}
      </g>
    );
  });

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={`absolute inset-0 w-full h-full lp-g-${g}${run ? " lp-run" : ""}`}
      role="img"
      aria-label="Laraperf: a query waterfall where the same comments query repeats ten times as an N+1, until the agent eager-loads it into one query and the performance meter swings from red to green"
      onAnimationIteration={onIter}
      style={{ background: FACE }}
    >
      <style>{css}</style>
      <defs>
        <linearGradient id={`lp-title-${g}`} x1="0" x2="1">
          <stop offset="0" stopColor="#2b1055" />
          <stop offset=".45" stopColor="#7a2fc0" />
          <stop offset=".8" stopColor="#d4418e" />
          <stop offset="1" stopColor="#f0486c" />
        </linearGradient>
        <pattern id={`lp-grid-${g}`} width="10" height="10" patternUnits="userSpaceOnUse" x={bx0} y={rowsY - 2}>
          <path d="M10 0V10M0 10H10" stroke="#0e2e22" strokeWidth="0.6" fill="none" />
        </pattern>
        <pattern id={`lp-scan-${g}`} width="4" height="2" patternUnits="userSpaceOnUse">
          <rect width="4" height="1" fill="#000" opacity=".25" />
        </pattern>
        <radialGradient id={`lp-vig-${g}`} cx=".5" cy=".5" r=".75">
          <stop offset=".6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".5" />
        </radialGradient>
        <linearGradient id={`lp-sweep-${g}`} x1="0" x2="1">
          <stop offset="0" stopColor={PHOS} stopOpacity="0" />
          <stop offset=".85" stopColor={PHOS} stopOpacity=".22" />
          <stop offset="1" stopColor={PHOS} stopOpacity=".95" />
        </linearGradient>
        <radialGradient id={`lp-dial-${g}`} cx=".5" cy=".9" r=".9">
          <stop offset="0" stopColor={LIGHT} />
          <stop offset="1" stopColor={FACE2} />
        </radialGradient>
      </defs>
      <rect {...A("master")} width="1" height="1" fill="none" />

      {/* ── toolbar ─────────────────────────────────────────────────────── */}
      <path d={`M0 17.5H${W}`} stroke={SHADOW} />
      <path d={`M0 18.5H${W}`} stroke={LIGHT} />
      <path d="M5 9.5h3l2-5 3 9.5 2.4-6.5 1.6 2h3" stroke={BRAND} strokeWidth={1.7} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <text x={22} y={12.6} fontFamily={SANS} fontWeight={800} fontSize={8.6} fill={INK} letterSpacing={-0.2}>
        laraperf
      </text>
      {btnEls}
      {!compact && (
        <text x={bx + 6} y={11.6} fontFamily={MONO} fontSize={5.4} fill={INK_SOFT}>
          session-…xK9mQp
        </text>
      )}
      <circle {...A("rec")} cx={W - 42} cy={9} r={2.6} fill={RED} />
      <text x={W - 37} y={11.4} fontFamily={MONO} fontWeight={700} fontSize={6} fill={INK}>
        REC
      </text>
      <text x={W - 22} y={11.4} fontFamily={MONO} fontSize={6} fill={INK_SOFT}>
        120s
      </text>

      {/* ── CRT query waterfall ─────────────────────────────────────────── */}
      {sunken(L.x, L.y, L.w, L.h, CRT)}
      <rect x={bx0} y={rowsY - 2} width={bw} height={(N + 1) * rowH + 2} fill={`url(#lp-grid-${g})`} />
      <T x={L.x + 6} y={L.y + 10} fill={PHOS} fontWeight={700}>
        GET /posts
      </T>
      {!compact && (
        <T x={L.x + 42} y={L.y + 10} fill={PHOS_DIM}>
          · batch 7f3a
        </T>
      )}
      <g {...A("red", op(true))}>
        <T x={L.x + L.w - 6} y={L.y + 10} fill={RED} fontWeight={700} textAnchor="end">
          Σ 11 queries
        </T>
      </g>
      <g {...A("grn", op(false))}>
        <T x={L.x + L.w - 6} y={L.y + 10} fill={PHOS} fontWeight={700} textAnchor="end">
          Σ 2 queries
        </T>
      </g>
      <g {...A("cap", op(false))}>
        <T x={L.x + L.w - 6} y={L.y + 10} fill={AMBER} textAnchor="end">
          Σ …
        </T>
      </g>
      <path d={`M${L.x + 4} ${L.y + 13.5}H${L.x + L.w - 4}`} stroke="#123a2b" strokeWidth={0.7} />

      {/* green flash across row 1 when the queries merge */}
      <rect {...A("flash", op(false))} x={L.x + 3} y={rowY(1) - 2} width={L.w - 6} height={rowH} fill={GREEN} />

      {/* rows */}
      {Array.from({ length: N + 1 }, (_, i) => {
        const y = rowY(i);
        const isPost = i === 0;
        const col = isPost ? "#46c2ff" : RED;
        const hi = isPost ? "#b8e9ff" : RED_HI;
        const lx = L.x + 6;
        const ly = y + barH - 0.4;
        let label: React.ReactNode;
        if (isPost) label = <T x={lx} y={ly} fill="#8fdcff">{compact ? "posts" : "select * from posts"}</T>;
        else if (i === 1)
          label = (
            <T x={lx} y={ly} fill={RED_HI}>
              {compact ? "comments" : "select * from comments"}
              <tspan fill={PHOS_DIM}> ={i}</tspan>
            </T>
          );
        else
          label = (
            <T x={lx} y={ly} fill="#c0485d" xmlSpace="preserve">
              {compact ? '   "    ' : '  "      "      "      '}
              <tspan fill={PHOS_DIM}>={i}</tspan>
            </T>
          );
        return (
          <g key={i}>
            <g {...A(`lbl${i}`, op(true))}>{label}</g>
            <g {...A(`bar${i}`, barBox)}>
              <rect x={xs[i] - 1} y={y - 1} width={ws[i] + 2} height={barH + 2} fill={col} opacity={0.22} />
              <rect x={xs[i]} y={y} width={ws[i]} height={barH} fill={col} />
              <rect x={xs[i]} y={y} width={ws[i]} height={1} fill={hi} />
            </g>
          </g>
        );
      })}

      {/* phosphor afterglow: ghosts of the queries that eager loading removed */}
      <g {...A("ghost", op(false))}>
        {Array.from({ length: N - 1 }, (_, k) => {
          const i = k + 2;
          return (
            <rect key={i} x={r2(xs[i]) + 0.5} y={rowY(i) + 0.5} width={r2(ws[i]) - 1} height={barH - 1} fill="none" stroke={RED} strokeWidth={0.6} strokeDasharray="1.5 1" opacity={0.4} />
          );
        })}
      </g>

      {/* the eager-loaded replacement */}
      <g {...A("glbl", op(false))}>
        <T x={L.x + 6} y={rowY(1) + barH - 0.4} fill={GREEN_HI} fontWeight={700}>
          {compact ? "comments in(…)" : "comments where post_id in(…)"}
        </T>
      </g>
      <g {...A("green", { ...barBox, opacity: 0 })}>
        <rect x={xs[1] - 1} y={rowY(1) - 1} width={greenW + 2} height={barH + 2} fill={GREEN} opacity={0.25} />
        <rect x={xs[1]} y={rowY(1)} width={greenW} height={barH} fill={GREEN} />
        <rect x={xs[1]} y={rowY(1)} width={greenW} height={1} fill={GREEN_HI} />
      </g>

      {/* N+1 bracket */}
      <g {...A("red", op(true))}>
        <path
          d={`M${r2(xs[N] + ws[N] + 3)} ${rowY(1)}h2V${rowY(N) + barH}h-2M${r2(xs[N] + ws[N] + 5)} ${r2((rowY(1) + rowY(N) + barH) / 2)}h1.6`}
          stroke={RED}
          strokeWidth={0.8}
          fill="none"
        />
      </g>

      {/* big phosphor verdict in the empty corner under the staircase */}
      <g {...A("red", op(true))}>
        <T x={bx0 + 5} y={rowY(N) + barH} fill={RED} fontSize={15} fontWeight={800} opacity={0.9}>N+1</T>
      </g>
      <g {...A("grn", op(false))}>
        <T x={bx0 + 5} y={rowY(N) + barH} fill={PHOS} fontSize={15} fontWeight={800} opacity={0.9}>1+1</T>
      </g>

      {/* capture sweep */}
      <g {...A("sweep", op(false))}>
        <rect x={bx0 - 18} y={rowsY - 2} width={18} height={(N + 1) * rowH + 2} fill={`url(#lp-sweep-${g})`} />
      </g>

      {/* time axis */}
      <path d={`M${bx0} ${axisY}H${bx0 + bw}`} stroke={PHOS_DIM} strokeWidth={0.6} />
      {[0, 50, 100, 150, 200, 250].map((ms) => (
        <path key={ms} d={`M${r2(bx0 + (bw * ms) / 250)} ${axisY}v2`} stroke={PHOS_DIM} strokeWidth={0.6} />
      ))}
      {[0, 100, 200].map((ms) => (
        <T key={ms} x={r2(bx0 + (bw * ms) / 250)} y={axisY + 7.5} fill={PHOS_DIM} fontSize={5} textAnchor={ms === 0 ? "start" : "middle"}>
          {ms === 200 ? "200ms" : ms}
        </T>
      ))}

      {/* status badge */}
      <g {...A("red", op(true))}>
        <rect x={L.x + 5} y={badgeY} width={L.w - 10} height={10} fill="#3a0a16" stroke={RED} strokeWidth={0.7} />
        <T x={L.x + 9} y={badgeY + 7.1} fill={RED_HI} fontWeight={700}>
          {compact ? "⚠ N+1 · comments ×10" : "⚠ N+1 DETECTED · comments ×10 · 412ms"}
        </T>
      </g>
      <g {...A("grn", op(false))}>
        <rect x={L.x + 5} y={badgeY} width={L.w - 10} height={10} fill="#063a27" stroke={GREEN} strokeWidth={0.7} />
        <T x={L.x + 9} y={badgeY + 7.1} fill={GREEN_HI} fontWeight={700}>
          {compact ? "✓ eager loaded · 2 q" : "✓ EAGER LOADED · 2 queries · 38ms"}
        </T>
      </g>
      <g {...A("cap", op(false))}>
        <rect x={L.x + 5} y={badgeY} width={L.w - 10} height={10} fill="#2a1d08" stroke={AMBER} strokeWidth={0.7} />
        <T x={L.x + 9} y={badgeY + 7.1} fill={AMBER}>
          {compact ? "◉ perf:watch · capturing" : "◉ perf:watch · capturing requests…"}
        </T>
      </g>

      <rect x={L.x + 2} y={L.y + 2} width={L.w - 4} height={L.h - 4} fill={`url(#lp-scan-${g})`} pointerEvents="none" />
      <rect x={L.x + 2} y={L.y + 2} width={L.w - 4} height={L.h - 4} fill={`url(#lp-vig-${g})`} pointerEvents="none" />

      {/* ── meter ───────────────────────────────────────────────────────── */}
      {miniWin(Rx, gTop, RW, gH, "ms / request")}
      {sunken(Rx + 4, gTop + 14, RW - 8, gH - 18, `url(#lp-dial-${g})`)}
      <path d={arc(-90, -25, gr)} stroke={GREEN} strokeWidth={5} fill="none" />
      <path d={arc(-25, 25, gr)} stroke="#f6c544" strokeWidth={5} fill="none" />
      <path d={arc(25, 90, gr)} stroke={RED} strokeWidth={5} fill="none" />
      {Array.from({ length: 13 }, (_, k) => {
        const d = -90 + k * 15;
        const major = k % 3 === 0;
        const [x1, y1] = pt(d, gr - 3.5);
        const [x2, y2] = pt(d, gr - (major ? 9 : 6.5));
        return <path key={k} d={`M${x1} ${y1}L${x2} ${y2}`} stroke={INK} strokeWidth={major ? 0.9 : 0.5} />;
      })}
      <text x={cx - gr} y={cy + 7.5} textAnchor="middle" fontFamily={MONO} fontSize={5.2} fill={INK_SOFT}>
        0
      </text>
      <text x={cx + gr} y={cy + 7.5} textAnchor="middle" fontFamily={MONO} fontSize={5.2} fill={INK_SOFT}>
        500
      </text>
      <text x={cx} y={cy - gr + 15} textAnchor="middle" fontFamily={MONO} fontSize={5} fill={INK_SOFT}>
        250
      </text>
      {/* LCD */}
      <rect x={cx - 17} y={cy + 4} width={34} height={10} fill="#141018" stroke={INK} strokeWidth={0.6} />
      <g {...A("red", op(true))}>
        <T x={cx} y={cy + 11.6} textAnchor="middle" fill={RED} fontWeight={700} fontSize={6.6}>412ms</T>
      </g>
      <g {...A("grn", op(false))}>
        <T x={cx} y={cy + 11.6} textAnchor="middle" fill={PHOS} fontWeight={700} fontSize={6.6}>38ms</T>
      </g>
      <g {...A("cap", op(false))}>
        <T x={cx} y={cy + 11.6} textAnchor="middle" fill={AMBER} fontSize={6.6}>– – –</T>
      </g>
      {/* needle (an invisible circle centers the fill-box on the pivot) */}
      <g transform={`translate(${cx} ${cy})`}>
        <g {...A("needle", { transformBox: "fill-box", transformOrigin: "50% 50%", transform: "rotate(58deg)" })}>
          <circle r={gr - 3} fill="none" />
          <path d={`M0 ${-(gr - 4)}L1.7 0L0 2.5L-1.7 0Z`} fill={INK} />
          <path d={`M0 ${-(gr - 4)}L0.7 ${-(gr - 12)}H-0.7Z`} fill={RED} />
        </g>
        <circle r={3.2} fill={INK_SOFT} stroke={INK} strokeWidth={0.6} />
        <circle r={1.1} cx={-0.8} cy={-0.8} fill={LIGHT} opacity={0.7} />
      </g>

      {/* ── agent terminal ──────────────────────────────────────────────── */}
      {miniWin(Rx, tTop, RW, tH, "MS-DOS · artisan")}
      {sunken(Rx + 2, tTop + 12, RW - 4, tH - 14, "#0b0816")}

      <clipPath id={`lp-tclip-${g}`}>
        <rect x={Rx + 4} y={tTop + 13} width={RW - 8} height={tH - 16} />
      </clipPath>
      <g clipPath={`url(#lp-tclip-${g})`}>
      <g {...A("tscroll")}>
      <g {...A("t-query", op(true))}>
        <T x={tx} y={line(0)} fill={AMBER}>$ artisan perf:query --n1=3</T>
      </g>
      <g {...A("t-watch", op(false))}>
        <T x={tx} y={line(0)} fill={AMBER}>$ artisan perf:watch</T>
      </g>
      <g {...A("t-rec", op(false))}>
        <T x={tx} y={line(1)} fill="#8a7aa3"><tspan fill={RED}>●</tspan> session …xK9mQp 120s</T>
      </g>
      {[
        <>{'{"n1":[{"count": '}<tspan fill={RED} fontWeight={700}>10</tspan>,</>,
        <>{'  "table": "comments",'}</>,
        <>{'  "sql": "…post_id = ?",'}</>,
        <>{'  "src": "PostCtrl.php:24"}]}'}</>,
      ].map((c, k) => (
        <g key={k} {...A(`t-json${k}`, op(true))}>
          <T x={tx} y={line(1 + k)} fill="#cdbfe0" xmlSpace="preserve">{c}</T>
        </g>
      ))}
      <g {...A("t-cursor", op(true))}>
        <T x={tx} y={line(5)} fill={AMBER}>$ <tspan fill={LIGHT}>▌</tspan></T>
      </g>
      <g {...A("t-fix", op(false))}>
        <T x={tx} y={line(5)} fill={PHOS}>+ Post::with('comments')</T>
      </g>
      <g {...A("t-requery", op(false))}>
        <T x={tx} y={line(6)} fill={AMBER}>$ artisan perf:query --n1=3</T>
      </g>
      <g {...A("t-ok", op(false))}>
        <T x={tx} y={line(7)} fill="#cdbfe0">{'{"n1":[]}'} <tspan fill={PHOS}>✓ 2 queries</tspan></T>
      </g>
      <g {...A("t-explain", op(false))}>
        <T x={tx} y={line(8)} fill={AMBER}>$ artisan perf:explain</T>
      </g>
      <g {...A("t-plan", op(false))}>
        <T x={tx} y={line(9)} fill="#cdbfe0">{'"Index Scan" '}<tspan fill={PHOS}>0.04ms ✓</tspan></T>
      </g>
      {/* typing covers: slide right to reveal the command */}
      {Object.entries(typing).map(([name, [, , chars, k]]) => (
        <rect
          key={name}
          {...A(`cover-${name}`, { opacity: 0 })}
          x={tx - 0.5}
          y={line(k) - 5.6}
          width={r2(chars * CW + 2)}
          height={7}
          fill="#0b0816"
        />
      ))}
      </g>
      </g>

      {/* the agent */}
      <g {...A("jump")}>
        <g transform={`translate(${r2(robX)} ${r2(robY)})`}>
          {PIX.flatMap((row, y) =>
            [...row].map((c, x) =>
              c === "." ? null : <rect key={`${x}-${y}`} x={x * P} y={y * P} width={P + 0.05} height={P + 0.05} fill={PIX_COL[c]} />,
            ),
          )}
          {(
            [
              ["r-red", RED, true],
              ["r-grn", GREEN, false],
              ["r-amb", "#f6c544", false],
            ] as const
          ).map(([n, c, on]) => (
            <g key={n} {...A(n, op(on))}>
              <rect x={5 * P} y={0} width={2 * P} height={P} fill={c} />
              <rect x={5 * P} y={11 * P} width={2 * P} height={P} fill={c} />
            </g>
          ))}
          <g {...A("r-normal", op(true))}>
            <g {...A("eyes")}>
              <rect x={4 * P} y={4 * P} width={P} height={P * 2} fill={PHOS} />
              <rect x={7 * P} y={4 * P} width={P} height={P * 2} fill={PHOS} />
            </g>
          </g>
          <g {...A("r-happy", op(false))}>
            {[3, 7].map((x0) => (
              <g key={x0} fill={PHOS}>
                <rect x={x0 * P} y={5 * P} width={P} height={P} />
                <rect x={(x0 + 1) * P} y={4 * P} width={P} height={P} />
                <rect x={(x0 + 2) * P} y={5 * P} width={P} height={P} />
              </g>
            ))}
          </g>
        </g>
      </g>
    </svg>
  );
};
