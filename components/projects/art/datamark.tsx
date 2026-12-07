// Datamark: "Use Markdown as a Data Format". A plan.md open in Notepad and the
// typed `Plan` object in a VB-style property grid, row-aligned like a two-way
// mirror. While active, a pointer edits one side (ticks a task, renames the
// quarter) and a token shuttles across via parse() / stringify() to flip the
// matching row on the other side. Inactive: a still, consistent frame.
import React, { useEffect, useRef, useState } from "react";
import type { ArtProps } from "./kit";
import "./datamark.css";

type Side = "L" | "R";
interface Plan {
  q: number; // quarter in the title, "Roadmap for Q3"
  done: [boolean, boolean, boolean];
}
const INIT: Plan = { q: 3, done: [true, false, true] };
const TASKS = ["Parse AST", "Validate", "Ship v1"];

// Steps alternate sides; after one pass the tasks are back to INIT (the
// quarter keeps counting up, as roadmaps do).
type Step = { side: Side; kind: "task"; i: 0 | 1 | 2 } | { side: Side; kind: "title" };
const STEPS: Step[] = [
  { side: "L", kind: "task", i: 1 },
  { side: "R", kind: "task", i: 2 },
  { side: "L", kind: "task", i: 0 },
  { side: "R", kind: "title" },
  { side: "L", kind: "task", i: 2 },
  { side: "R", kind: "task", i: 1 },
  { side: "R", kind: "task", i: 0 },
];

// ── Geometry (viewBox units = CSS px at the 384px desktop size) ─────────────
const W = 384;
const LX = 7;
const RX = 223;
const WW = 154;
const WY = 30;
const ROWS = 8;
const NOTE_X = LX + 7; // notepad text start
const NOTE_FS = 7.2;
const NOTE_CW = NOTE_FS * 0.602;
const NAME_X = RX + 6;
const VAL_X = RX + 44; // value column start (grid divider at VAL_X - 3)
const VAL_FS = 6.6;
const VAL_CW = VAL_FS * 0.602;
const TASK_ROW = (i: number) => 5 + i;
const TITLE_ROW = 3;

const C = {
  face: "#e6dcee",
  light: "#fffaff",
  hi: "#f4eef8",
  shadow: "#9583ad",
  dark: "#1e1433",
  ink: "#1e1433",
  soft: "#6d5c85",
  pink: "#f7b6d2",
  pinkDeep: "#c2267a",
  sel: "#2b1055",
};

function geo(H: number) {
  const wb = H - 5;
  const ct = WY + 27;
  const cb = wb - 15;
  const lh = (cb - ct) / ROWS;
  const mid = (r: number) => ct + lh * (r + 0.5);
  return { wb, ct, cb, lh, mid };
}

// ── Win98 primitives ────────────────────────────────────────────────────────

const Raised: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => (
  <g shapeRendering="crispEdges">
    <rect x={x} y={y} width={w} height={h} fill={C.face} />
    <rect x={x} y={y} width={w} height={1} fill={C.light} />
    <rect x={x} y={y} width={1} height={h} fill={C.light} />
    <rect x={x} y={y + h - 1} width={w} height={1} fill={C.dark} />
    <rect x={x + w - 1} y={y} width={1} height={h} fill={C.dark} />
    <rect x={x + 1} y={y + h - 2} width={w - 2} height={1} fill={C.shadow} />
    <rect x={x + w - 2} y={y + 1} width={1} height={h - 2} fill={C.shadow} />
  </g>
);

const Sunken: React.FC<{ x: number; y: number; w: number; h: number; fill?: string; thin?: boolean }> = ({
  x,
  y,
  w,
  h,
  fill = "#fff",
  thin,
}) => (
  <g shapeRendering="crispEdges">
    <rect x={x} y={y} width={w} height={h} fill={fill} />
    <rect x={x} y={y} width={w} height={1} fill={C.shadow} />
    <rect x={x} y={y} width={1} height={h} fill={C.shadow} />
    <rect x={x} y={y + h - 1} width={w} height={1} fill={C.light} />
    <rect x={x + w - 1} y={y} width={1} height={h} fill={C.light} />
    {!thin && (
      <>
        <rect x={x + 1} y={y + 1} width={w - 2} height={1} fill={C.dark} />
        <rect x={x + 1} y={y + 1} width={1} height={h - 2} fill={C.dark} />
      </>
    )}
  </g>
);

const Check: React.FC<{ x: number; y: number; on: boolean }> = ({ x, y, on }) => (
  <g>
    <Sunken x={x} y={y} w={7} h={7} />
    {on && (
      <path
        d={`M${x + 1.8} ${y + 3.4} l1.3 1.4 l2.4 -2.9`}
        fill="none"
        stroke={C.ink}
        strokeWidth={1.25}
        strokeLinecap="square"
      />
    )}
  </g>
);

const TitleBar: React.FC<{ x: number; y: number; w: number; label: string; icon: "note" | "grid"; on: boolean }> = ({
  x,
  y,
  w,
  label,
  icon,
  on,
}) => {
  const id = `dm-tb-${icon}`;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-on`} x1="0" x2="1">
          <stop offset="0" stopColor="#0d0b10" />
          <stop offset="0.55" stopColor="#6b2a63" />
          <stop offset="1" stopColor="#f08cbc" />
        </linearGradient>
        <linearGradient id={`${id}-off`} x1="0" x2="1">
          <stop offset="0" stopColor="#7f6e96" />
          <stop offset="1" stopColor="#c2aac0" />
        </linearGradient>
      </defs>
      <rect x={x} y={y} width={w} height={11} fill={`url(#${id}-${on ? "on" : "off"})`} shapeRendering="crispEdges" />
      {icon === "note" ? (
        <g shapeRendering="crispEdges">
          <rect x={x + 2} y={y + 2} width={6} height={7} fill="#fff" stroke={C.dark} strokeWidth={0.6} />
          <rect x={x + 3.2} y={y + 3.8} width={3.6} height={0.7} fill="#4ee8f5" />
          <rect x={x + 3.2} y={y + 5.5} width={3.6} height={0.7} fill={C.shadow} />
          <rect x={x + 3.2} y={y + 7.1} width={2.4} height={0.7} fill={C.shadow} />
        </g>
      ) : (
        <g shapeRendering="crispEdges">
          <rect x={x + 2} y={y + 2} width={7} height={7} fill="#fff" stroke={C.dark} strokeWidth={0.6} />
          <rect x={x + 2} y={y + 2} width={2.6} height={7} fill={C.pink} stroke={C.dark} strokeWidth={0.6} />
          <rect x={x + 2} y={y + 4.4} width={7} height={0.6} fill={C.dark} />
          <rect x={x + 2} y={y + 6.6} width={7} height={0.6} fill={C.dark} />
        </g>
      )}
      <text x={x + 11} y={y + 8} fontSize={6.6} fontWeight={700} fill="#fff" className="dm-ui">
        {label}
      </text>
      {/* _ □ × */}
      {[0, 1, 2].map((k) => {
        const bx = x + w - 27 + k * 8.5 + (k === 2 ? 1 : 0);
        return (
          <g key={k}>
            <Raised x={bx} y={y + 2} w={8} h={7} />
            {k === 0 && <rect x={bx + 2} y={y + 6} width={3} height={1} fill={C.ink} shapeRendering="crispEdges" />}
            {k === 1 && (
              <rect x={bx + 2} y={y + 3.5} width={3.5} height={3} fill="none" stroke={C.ink} strokeWidth={0.8} shapeRendering="crispEdges" />
            )}
            {k === 2 && (
              <path d={`M${bx + 2.2} ${y + 3.7} l3.4 3 m0 -3 l-3.4 3`} stroke={C.ink} strokeWidth={0.95} />
            )}
          </g>
        );
      })}
    </g>
  );
};

const Cursor: React.FC = () => (
  <path
    d="M0 0 V11.2 L2.7 8.7 L4.6 12.9 L6.3 12.1 L4.5 8 H8 Z"
    fill="#fff"
    stroke="#000"
    strokeWidth={0.8}
    strokeLinejoin="miter"
  />
);

// ── Panes ───────────────────────────────────────────────────────────────────

const Notepad: React.FC<{
  H: number;
  plan: Plan;
  on: boolean;
  flash: { row: number; id: number } | null;
  line: number;
}> = ({ H, plan, on, flash, line }) => {
  const { wb, ct, cb, lh, mid } = geo(H);
  const base = (r: number) => mid(r) + NOTE_FS * 0.34;
  const t = (r: number, parts: React.ReactNode) => (
    <text key={r} x={NOTE_X} y={base(r)} fontSize={NOTE_FS} className="dm-mono" fill={C.ink} xmlSpace="preserve">
      {parts}
    </text>
  );
  const rule = <tspan fill="#a99bbb">---</tspan>;
  const hash = (n: number) => <tspan fill={C.pinkDeep} fontWeight={700}>{"#".repeat(n)} </tspan>;
  return (
    <g>
      <Raised x={LX} y={WY} w={WW} h={wb - WY} />
      <TitleBar x={LX + 3} y={WY + 3} w={WW - 6} label="plan.md - Notepad" icon="note" on={on} />
      <text x={LX + 6} y={WY + 22} fontSize={6.2} className="dm-ui" fill={C.ink} xmlSpace="preserve">
        <tspan textDecoration="underline">F</tspan>ile   <tspan textDecoration="underline">E</tspan>dit   <tspan textDecoration="underline">S</tspan>earch   <tspan textDecoration="underline">H</tspan>elp
      </text>
      <Sunken x={LX + 3} y={ct - 2} w={WW - 6} h={cb - ct + 4} />
      {/* scrollbar */}
      <g shapeRendering="crispEdges">
        <rect x={LX + WW - 12} y={ct} width={8} height={cb - ct} fill={C.hi} />
        <Raised x={LX + WW - 12} y={ct} w={8} h={8} />
        <path d={`M${LX + WW - 10} ${ct + 5.2} h4 l-2 -2.4 z`} fill={C.ink} />
        <Raised x={LX + WW - 12} y={cb - 8} w={8} h={8} />
        <path d={`M${LX + WW - 10} ${cb - 5.2} h4 l-2 2.4 z`} fill={C.ink} />
        <Raised x={LX + WW - 12} y={ct + 9} w={8} h={Math.round((cb - ct) * 0.55)} />
      </g>
      {flash && (
        <rect
          key={flash.id}
          className="dm-flash"
          x={LX + 5}
          y={mid(flash.row) - lh / 2 + 0.5}
          width={WW - 18}
          height={lh - 1}
          fill={C.pink}
        />
      )}
      {t(0, rule)}
      {t(1, <><tspan fill="#7a2fc0">id:</tspan> plan-001</>)}
      {t(2, rule)}
      {t(3, <>{hash(1)}<tspan fontWeight={700}>Roadmap for Q{plan.q}</tspan></>)}
      {t(4, <>{hash(2)}<tspan fontWeight={700}>Tasks</tspan></>)}
      {TASKS.map((name, i) =>
        t(TASK_ROW(i), (
          <>
            <tspan fill={C.soft}>- [</tspan>
            <tspan fill={C.pinkDeep} fontWeight={700}>{plan.done[i] ? "x" : " "}</tspan>
            <tspan fill={C.soft}>] </tspan>
            {name}
          </>
        )),
      )}
      {/* status bar */}
      <Sunken x={LX + 3} y={wb - 13} w={WW - 6} h={10} fill={C.face} thin />
      <text x={LX + WW - 8} y={wb - 5.6} fontSize={5.8} className="dm-ui" fill={C.ink} textAnchor="end">
        Ln {line + 1}, Col 4
      </text>
      <text x={LX + 6} y={wb - 5.6} fontSize={5.8} className="dm-ui" fill={C.soft}>
        UTF-8 · Markdown
      </text>
    </g>
  );
};

const Grid: React.FC<{
  H: number;
  plan: Plan;
  on: boolean;
  flash: { row: number; id: number } | null;
  ok: number;
  selecting: boolean;
}> = ({ H, plan, on, flash, ok, selecting }) => {
  const { wb, ct, cb, lh, mid } = geo(H);
  const base = (r: number) => mid(r) + 2.3;
  const cat = (r: number, label: string) => (
    <g key={`c${r}`}>
      <rect x={RX + 4} y={mid(r) - lh / 2} width={WW - 8} height={lh} fill={C.face} shapeRendering="crispEdges" />
      <rect x={RX + 6} y={mid(r) - 2.5} width={5} height={5} fill="#fff" stroke={C.soft} strokeWidth={0.6} shapeRendering="crispEdges" />
      <rect x={RX + 7.2} y={mid(r) - 0.3} width={2.6} height={0.7} fill={C.ink} shapeRendering="crispEdges" />
      <text x={RX + 14} y={base(r)} fontSize={6.4} fontWeight={700} className="dm-ui" fill={C.ink}>
        {label}
      </text>
    </g>
  );
  const prop = (r: number, name: string, value: React.ReactNode, type?: string) => (
    <g key={`p${r}`}>
      <text x={NAME_X} y={base(r)} fontSize={6.4} className="dm-ui" fill={C.ink}>
        {name}
      </text>
      {value}
      {type && (
        <text x={RX + WW - 14} y={base(r)} fontSize={5.4} className="dm-mono" fill="#a99bbb" textAnchor="end" fontStyle="italic">
          {type}
        </text>
      )}
    </g>
  );
  const str = (r: number, s: React.ReactNode) => (
    <text x={VAL_X} y={base(r)} fontSize={VAL_FS} className="dm-mono" fill={C.pinkDeep} xmlSpace="preserve">
      {s}
    </text>
  );
  const titleDigitX = VAL_X + '"Roadmap for Q'.length * VAL_CW;
  return (
    <g>
      <Raised x={RX} y={WY} w={WW} h={wb - WY} />
      <TitleBar x={RX + 3} y={WY + 3} w={WW - 6} label="Properties - Plan" icon="grid" on={on} />
      {/* object combo: "data  Plan" */}
      <Sunken x={RX + 4} y={WY + 15} w={WW - 8} h={10} />
      <text x={RX + 7} y={WY + 22.3} fontSize={6.2} className="dm-ui" fill={C.ink}>
        <tspan fontWeight={700}>data</tspan> <tspan fill={C.soft}>Plan</tspan>
      </text>
      <Raised x={RX + WW - 13} y={WY + 16} w={8} h={8} />
      <path d={`M${RX + WW - 11} ${WY + 19} h4 l-2 2.4 z`} fill={C.ink} />
      <Sunken x={RX + 3} y={ct - 2} w={WW - 6} h={cb - ct + 4} />
      {/* grid lines */}
      <g shapeRendering="crispEdges">
        {Array.from({ length: ROWS - 1 }, (_, r) => (
          <rect key={r} x={RX + 5} y={Math.round(mid(r) + lh / 2)} width={WW - 10} height={0.6} fill="#d8cde4" />
        ))}
        <rect x={VAL_X - 3} y={ct} width={0.6} height={cb - ct} fill="#d8cde4" />
      </g>
      {cat(0, "frontmatter")}
      {cat(2, "data : Plan")}
      {flash && (
        <rect
          key={flash.id}
          className="dm-flash"
          x={RX + 5}
          y={mid(flash.row) - lh / 2 + 0.5}
          width={WW - 10}
          height={lh - 1}
          fill={C.pink}
        />
      )}
      {prop(1, "id", str(1, '"plan-001"'), "string")}
      {prop(
        TITLE_ROW,
        "title",
        <g>
          {selecting && (
            <rect x={titleDigitX - 0.4} y={mid(TITLE_ROW) - 4} width={VAL_CW + 0.8} height={7.6} fill={C.sel} />
          )}
          {str(
            TITLE_ROW,
            <>
              "Roadmap for Q<tspan fill={selecting ? "#fff" : C.pinkDeep}>{plan.q}</tspan>"
            </>,
          )}
        </g>,
        "string",
      )}
      {prop(
        4,
        "tasks",
        <text x={VAL_X} y={base(4)} fontSize={VAL_FS} className="dm-mono" fill={C.ink}>
          Task[3]
        </text>,
        "array",
      )}
      {TASKS.map((_, i) =>
        prop(
          TASK_ROW(i),
          `[${i}].done`,
          <g>
            <Check x={VAL_X} y={mid(TASK_ROW(i)) - 3.5} on={plan.done[i]} />
            <text x={VAL_X + 10} y={base(TASK_ROW(i))} fontSize={VAL_FS} className="dm-mono" fill="#5b2a86" fontWeight={700}>
              {String(plan.done[i])}
            </text>
          </g>,
          "boolean",
        ),
      )}
      {/* status bar */}
      <Sunken x={RX + 3} y={wb - 13} w={WW - 6} h={10} fill={C.face} thin />
      {ok > 0 && (
        <rect key={ok} className="dm-flash" x={RX + 4} y={wb - 12} width={44} height={8} fill={C.pink} />
      )}
      <text x={RX + 7} y={wb - 5.6} fontSize={5.8} className="dm-ui" fill="#0f7a4a" fontWeight={700}>
        ✓ valid
      </text>
      <text x={RX + WW - 8} y={wb - 5.6} fontSize={5.8} className="dm-ui" fill={C.soft} textAnchor="end">
        Standard Schema · zod
      </text>
    </g>
  );
};

// ── Main ────────────────────────────────────────────────────────────────────

let fontRequested = false;
function useSerifFont() {
  useEffect(() => {
    if (fontRequested || typeof document === "undefined") return;
    fontRequested = true;
    if (document.getElementById("dm-font")) return;
    const l = document.createElement("link");
    l.id = "dm-font";
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap";
    document.head.appendChild(l);
  }, []);
}

interface Flight {
  id: number;
  dir: "parse" | "stringify";
  label: string;
  y: number;
  x0: number;
  x1: number;
}

export const DatamarkArt: React.FC<ArtProps> = ({ active, aspect }) => {
  const H = Math.round(W / (aspect || 2));
  const { mid, ct, cb, wb } = geo(H);
  useSerifFont();

  const [md, setMd] = useState<Plan>(INIT);
  const [obj, setObj] = useState<Plan>(INIT);
  const truth = useRef<Plan>(INIT);
  const [focus, setFocus] = useState<Side>("L");
  const [cursor, setCursor] = useState({ x: NOTE_X + 3.5 * NOTE_CW + 2, y: mid(TASK_ROW(1)) + 3 });
  const [press, setPress] = useState(0);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [flashL, setFlashL] = useState<{ row: number; id: number } | null>(null);
  const [flashR, setFlashR] = useState<{ row: number; id: number } | null>(null);
  const [ok, setOk] = useState(0);
  const [selecting, setSelecting] = useState(false);
  const [line, setLine] = useState(TASK_ROW(1));
  const step = useRef(0);
  const uid = useRef(0);

  useEffect(() => {
    if (!active) {
      // settle into a consistent still frame
      setFlight(null);
      setSelecting(false);
      setFlashL(null);
      setFlashR(null);
      setOk(0);
      setMd(truth.current);
      setObj(truth.current);
      return;
    }
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    const L_BOX = NOTE_X + 3.5 * NOTE_CW; // the char inside "[ ]"
    const R_BOX = VAL_X + 3.5;
    const titleDigitX = VAL_X + ('"Roadmap for Q'.length + 0.5) * VAL_CW;

    const run = () => {
      const s = STEPS[step.current % STEPS.length];
      step.current++;
      const row = s.kind === "task" ? TASK_ROW(s.i) : TITLE_ROW;
      const y = mid(row);
      const srcX = s.side === "L" ? L_BOX : s.kind === "task" ? R_BOX : titleDigitX;
      const dstX = s.side === "L" ? (s.kind === "task" ? R_BOX : titleDigitX) : s.kind === "task" ? L_BOX : NOTE_X + 16 * NOTE_CW;

      setFocus(s.side);
      setCursor({ x: srcX + 1, y: y + 1.5 });
      const next: Plan = {
        q: s.kind === "title" ? (truth.current.q % 4) + 1 : truth.current.q,
        done: [...truth.current.done] as Plan["done"],
      };
      if (s.kind === "task") next.done[s.i] = !next.done[s.i];

      let t = 600;
      if (s.kind === "title") {
        at(t, () => setSelecting(true));
        t += 380;
      }
      at(t, () => {
        setPress(++uid.current);
        setSelecting(false);
        truth.current = next;
        const flash = { row, id: ++uid.current };
        if (s.side === "L") {
          setMd(next);
          setFlashL(flash);
          setLine(row);
        } else {
          setObj(next);
          setFlashR(flash);
        }
      });
      t += 220;
      const dir = s.side === "L" ? "parse" : "stringify";
      const label =
        s.kind === "title"
          ? `"Q${next.q}"`
          : dir === "parse"
            ? String(next.done[s.i])
            : next.done[s.i]
              ? "[x]"
              : "[ ]";
      at(t, () => setFlight({ id: ++uid.current, dir, label, y, x0: srcX, x1: dstX }));
      t += 760;
      at(t, () => {
        const flash = { row, id: ++uid.current };
        if (s.side === "L") {
          setObj(next);
          setFlashR(flash);
          setOk(++uid.current);
        } else {
          setMd(next);
          setFlashL(flash);
          setLine(row);
        }
      });
      t += 900;
      at(t, () => setFlight(null));
      at(t + 300, run);
    };
    at(250, run);
    return () => timers.forEach((id) => window.clearTimeout(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, H]);

  const parsing = active && flight?.dir === "parse";
  const stringifying = active && flight?.dir === "stringify";
  const rail = (r: number) => mid(r);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      className="dm-root absolute inset-0 block h-full w-full select-none"
      role="img"
      aria-label="Datamark: plan.md in Notepad mirrors a typed Plan object; ticking a task on one side flips it on the other via parse and stringify"
    >
      <defs>
        <pattern id="dm-dots" width="8" height="8" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="1" height="1" fill="#ffffff" opacity="0.07" />
        </pattern>
        <linearGradient id="dm-mirror" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={C.pink} stopOpacity="0" />
          <stop offset="0.5" stopColor={C.pink} stopOpacity="0.7" />
          <stop offset="1" stopColor={C.pink} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* datamark.md: near-black page */}
      <rect width={W} height={H} fill="#0b0a0c" />
      <rect width={W} height={H} fill="url(#dm-dots)" />

      {/* headline, the site's elegant serif */}
      <text
        x={W / 2}
        y={21.5}
        fontSize={19}
        textAnchor="middle"
        className="dm-serif"
        fill="#efe9ee"
        textLength={226}
        lengthAdjust="spacingAndGlyphs"
        xmlSpace="preserve"
      >
        Use <tspan fill={C.pink} fontStyle="italic">Markdown</tspan> as a <tspan fill={C.pink} fontStyle="italic">Data Format</tspan>
      </text>
      <text x={10} y={14} fontSize={8.5} className="dm-serif" fill="#b3aab5">
        <tspan fill="#6f6772"># </tspan>datamark
      </text>
      {/* code-box crop marks like on datamark.md */}
      {[
        [3, WY - 3],
        [W - 3, WY - 3],
      ].map(([x, y], k) => (
        <path key={k} d={`M${x - 3} ${y} h6 M${x} ${y - 3} v6`} stroke="#4a454c" strokeWidth={0.8} />
      ))}

      {/* the mirror between the panes */}
      <g>
        {Array.from({ length: ROWS }, (_, r) =>
          r === 0 || r === 2 ? null : (
            <line key={r} x1={LX + WW + 1} x2={RX - 1} y1={rail(r)} y2={rail(r)} stroke="#4d4550" strokeWidth={0.7} strokeDasharray="1 2" />
          ),
        )}
        <rect x={W / 2 - 0.5} y={ct - 6} width={1} height={cb - ct + 12} fill="url(#dm-mirror)" />
        {Array.from({ length: ROWS }, (_, r) =>
          r === 0 || r === 2 ? null : (
            <rect key={r} x={W / 2 - 1.6} y={rail(r) - 1.6} width={3.2} height={3.2} fill="#0b0a0c" stroke={C.pink} strokeWidth={0.6} transform={`rotate(45 ${W / 2} ${rail(r)})`} />
          ),
        )}
        {flight && (
          <line
            key={flight.id}
            className="dm-rail"
            x1={LX + WW + 1}
            x2={RX - 1}
            y1={flight.y}
            y2={flight.y}
            stroke={C.pink}
            strokeWidth={1.2}
          />
        )}
        <g className="dm-mono" fontSize={6.6} textAnchor="middle">
          <text x={W / 2} y={WY + 13} fill={C.pink} className="dm-label" opacity={parsing ? 1 : 0.62}>
            parse()
          </text>
          <path d={`M${W / 2 - 18} ${WY + 19.5} h33 m-3 -2.2 l3 2.2 l-3 2.2`} fill="none" stroke={C.pink} strokeWidth={0.9} className="dm-label" opacity={parsing ? 1 : 0.62} />
          <path d={`M${W / 2 + 18} ${wb - 17.5} h-33 m3 -2.2 l-3 2.2 l3 2.2`} fill="none" stroke={C.pink} strokeWidth={0.9} className="dm-label" opacity={stringifying ? 1 : 0.62} />
          <text x={W / 2} y={wb - 6} fill={C.pink} className="dm-label" opacity={stringifying ? 1 : 0.62}>
            stringify()
          </text>
        </g>
      </g>

      <Notepad H={H} plan={md} on={focus === "L"} flash={active ? flashL : null} line={line} />
      <Grid H={H} plan={obj} on={focus === "R"} flash={active ? flashR : null} ok={active ? ok : 0} selecting={active && selecting} />

      {/* the token in transit */}
      {active && flight && (
        <g>
          {[2, 1, 0].map((k) => (
            <g
              key={`${flight.id}-${k}`}
              className={`dm-chip ${k ? `dm-ghost-${k}` : ""}`}
              style={{ "--x0": `${flight.x0}px`, "--x1": `${flight.x1}px`, "--y": `${flight.y}px` } as React.CSSProperties}
              opacity={k ? 0.32 / k : 1}
            >
              <g className={`dm-hop ${k ? `dm-ghost-${k}` : ""}`}>
                <rect
                  x={-(flight.label.length * 2.2 + 4)}
                  y={-5.5}
                  width={flight.label.length * 4.4 + 8}
                  height={11}
                  rx={5.5}
                  fill={C.pink}
                  stroke="#0b0a0c"
                  strokeWidth={k ? 0 : 0.8}
                />
                {!k && (
                  <text y={2.3} fontSize={6.8} textAnchor="middle" className="dm-mono" fill="#0b0a0c" fontWeight={700}>
                    {flight.label}
                  </text>
                )}
              </g>
            </g>
          ))}
        </g>
      )}

      {/* pointer */}
      <g className="dm-cursor" style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}>
        {active && press > 0 && (
          <circle key={`r${press}`} className="dm-ring" cx={0} cy={0} r={5} fill="none" stroke={C.pinkDeep} strokeWidth={1} />
        )}
        <g key={press} className={active && press ? "dm-press" : undefined}>
          <Cursor />
        </g>
      </g>
    </svg>
  );
};
