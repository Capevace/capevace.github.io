// Art for "Thesis: Data Wizard": a Win98-style *Setup Wizard* dialog (the pun)
// in synthwave colours. The classic wizard side banner holds a pixel wizard
// standing on the bound thesis (13.03.2025, mortarboard on top), waving his
// wand at a stack of documents (PDF, DOCX, a photographed receipt). Through
// an "LLM" chip the documents become a validated JSON form whose fields type
// themselves in, then "Next >" is pressed and turns into "Finish".
//
// The still frame is the finished state (filled form, valid, Finish).
// While `active`, CSS keyframes (transform/opacity only) replay the extraction.
import React, { useId } from "react";
import type { ArtProps } from "./kit";
import "./thesis-data-wizard.css";

const W = 384;
const UI = 'Tahoma, Verdana, "Segoe UI", sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

const C = {
  ink: "#1e1433",
  soft: "#5a4870",
  face: "#e6dcee",
  light: "#fffaff",
  hi: "#f4eef8",
  shadow: "#9583ad",
  gold: "#ffd23f",
  white: "#ffffff",
};

/* ── pixel sprites ─────────────────────────────────────────────────────── */

type Pal = Record<string, string>;

/** Pixel sprite → rects, merging horizontal runs of one colour */
function sprite(rows: string[], pal: Pal) {
  const out: React.ReactElement[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let e = x + 1;
      while (e < row.length && row[e] === ch) e++;
      if (pal[ch]) out.push(<rect key={`${x}-${y}`} x={x} y={y} width={e - x} height={1} fill={pal[ch]} />);
      x = e;
    }
  });
  return out;
}

// 24×30, facing right; the hand sits at columns 20-21, rows 22-23
const WIZARD = [
  "......KKK...............",
  ".....KHHHK..............",
  "......KKHHK.............",
  "........KHHK............",
  "........KHHK............",
  ".......KHHYHK...........",
  ".......KHYYYK...........",
  "......KHHHYHHK..........",
  "......KHhHHHHHK.........",
  ".....KHhHHHHHHK.........",
  ".....KHhHHHHYHHK........",
  "....KHhHHHHYYYHK........",
  "....KBBBBBBBBBBBK.......",
  "..KKHHHHHHHHHHHHHKK.....",
  ".KhhhhhhhhhhhhhhhhhK....",
  "..KKKKKKKKKKKKKKKKK.....",
  "......KSSSSSSSK.........",
  "......KSSESSESK.........",
  "......KSSSSSSSSK........",
  ".....KWWWWSSWWWK........",
  "....KRWWWWWWWWWRK.......",
  "...KRRWWWWWWWWWRRKKK....",
  "...KRRRWWWWWWWWRRRRRSSK.",
  "..KRRRRWWWWWWWRRRRRRSSK.",
  "..KRRrRRWWWWWRRRrRKKKK..",
  "..KRRrRRRWWWRRRRrRK.....",
  ".KRRrRRRRRWRRRRRRrRK....",
  ".KRRrRRRYRRRRRYRRrRK....",
  "KRRrRRRRRRRRRRRRRRrRK...",
  "KKKKKKKKKKKKKKKKKKKKK...",
];
const WIZ_PAL: Pal = {
  K: "#1e1433",
  H: "#4b36c9",
  h: "#2f2290",
  Y: "#ffd23f",
  B: "#ff7ae0",
  S: "#f6c49c",
  E: "#1e1433",
  W: "#f4eef8",
  R: "#6a3fd6",
  r: "#4a2aa6",
};
const WIZ_RECTS = sprite(WIZARD, WIZ_PAL);

// graduation cap (mortarboard) with a gold tassel
const CAP = [
  "......KK......",
  "....KKLLKK....",
  "..KKLCCCCLKK..",
  "KKCCCCCCCCCCKK",
  "..KKCCCCCCKKY.",
  "...KKKKKKKK.Y.",
  "...KcccccK..Y.",
  "...KKKKKKK.YY.",
];
const CAP_RECTS = sprite(CAP, { K: "#1e1433", C: "#4a2a9e", L: "#8f6ae0", c: "#2b1055", Y: "#ffd23f" });

/** 4-point pixel twinkle centred on 0,0 */
const Spark: React.FC<{ c?: string }> = ({ c = "#ffe46b" }) => (
  <g>
    <rect x={-0.75} y={-3.5} width={1.5} height={7} fill={c} />
    <rect x={-3.5} y={-0.75} width={7} height={1.5} fill={c} />
    <rect x={-1} y={-1} width={2} height={2} fill="#fff" />
  </g>
);

/* ── Win98 chrome ──────────────────────────────────────────────────────── */

type Box = { x: number; y: number; w: number; h: number; fill?: string };

/** raised bevel: light top/left, dark bottom/right */
const Raised: React.FC<Box & { thin?: boolean }> = ({ x, y, w, h, fill = C.face, thin }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={C.ink} />
    <rect x={x} y={y} width={w - 1} height={h - 1} fill={C.light} />
    <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} fill={C.shadow} />
    {!thin && <rect x={x + 1} y={y + 1} width={w - 3} height={h - 3} fill={C.hi} />}
    <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} fill={fill} />
  </g>
);

/** sunken field: dark top/left, light bottom/right */
const Sunken: React.FC<Box> = ({ x, y, w, h, fill = C.white }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={C.light} />
    <rect x={x} y={y} width={w - 1} height={h - 1} fill={C.shadow} />
    <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} fill={C.hi} />
    <rect x={x + 1} y={y + 1} width={w - 3} height={h - 3} fill={C.ink} />
    <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} fill={fill} />
  </g>
);

const Lines: React.FC<{ x: number; y: number; w: number[]; gap?: number; c?: string }> = ({
  x,
  y,
  w,
  gap = 3,
  c = "#b9acd0",
}) => (
  <g fill={c}>
    {w.map((lw, i) => (
      <rect key={i} x={x} y={y + i * gap} width={lw} height={1} />
    ))}
  </g>
);

/** text that should be antialiased even inside the crispEdges svg */
const T: React.FC<React.SVGProps<SVGTextElement>> = (p) => <text shapeRendering="auto" {...p} />;

const FIELDS = [
  { k: "vendor", v: "ACME GmbH" },
  { k: "invoice_no", v: "RE-2025-031" },
  { k: "date", v: "2025-03-13" },
  { k: "total", v: "1.337,00 €" },
];

export const ThesisDataWizardArt: React.FC<ArtProps> = ({ active, aspect }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (s: string) => `tw-${uid}-${s}`;
  const H = Math.round(W / (aspect || 2));
  const mid = Math.round((H - 192) / 2); // extra 16:9 height: half above the content row

  // banner
  const BX = 3;
  const BY = 17;
  const BW = 112;
  const BH = H - 29 - BY;
  const floor = BY + BH; // banner bottom
  const bookY = floor - 30;
  const wizX = 36;
  const wizY = bookY - 88; // wizard feet on the book
  // content
  const CX = 122;
  const FX = 216;
  const FW = W - 7 - FX;
  const btnY = H - 21;
  const tipX = wizX + 74;
  const tipY = wizY + 45;
  const px = (n: number) => `${n}px`;
  const toDocs = (dx: number, dy: number) => ({
    "--x0": px(tipX),
    "--y0": px(tipY),
    "--xm": px(tipX + 16),
    "--ym": px(tipY - 26),
    "--x1": px(CX + 24 + dx),
    "--y1": px(mid + 76 + dy),
  });
  const toForm = (row: number) => ({
    "--x0": px(CX + 44),
    "--y0": px(mid + 86),
    "--xm": px(CX + 75),
    "--ym": px(mid + 70),
    "--x1": px(FX + 80),
    "--y1": px(mid + 66 + row * 15.5),
  });
  const sparks = [toDocs(0, 0), toForm(0), toDocs(8, -10), toForm(1), toDocs(-4, 8), toForm(3)];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={`tw-root absolute inset-0 w-full h-full ${active ? "tw-on" : ""}`}
      role="img"
      aria-label="Data Wizard Setup: a pixel wizard standing on the bound thesis (13.03.2025) waves his wand over a PDF, a Word file and a receipt photo, which an LLM turns into a filled, validated JSON form"
      shapeRendering="crispEdges"
    >
      <defs>
        <linearGradient id={id("title")} x1="0" x2="1">
          <stop offset="0" stopColor="#2b1055" />
          <stop offset="0.45" stopColor="#7a2fc0" />
          <stop offset="0.8" stopColor="#d4418e" />
          <stop offset="1" stopColor="#f0486c" />
        </linearGradient>
        <linearGradient id={id("sky")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#0f0726" />
          <stop offset="0.45" stopColor="#2b1055" />
          <stop offset="0.78" stopColor="#7a2fc0" />
          <stop offset="1" stopColor="#d4418e" />
        </linearGradient>
        <linearGradient id={id("sun")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffe46b" />
          <stop offset="0.55" stopColor="#ff9a5a" />
          <stop offset="1" stopColor="#ff4f9a" />
        </linearGradient>
        <linearGradient id={id("prog")} x1="0" x2="1">
          <stop offset="0" stopColor="#7a2fc0" />
          <stop offset="1" stopColor="#d4418e" />
        </linearGradient>
        <clipPath id={id("banner")}>
          <rect x={BX} y={BY} width={BW} height={BH} />
        </clipPath>
        <clipPath id={id("docs")}>
          <rect x={CX - 2} y={40} width={58} height={82} />
        </clipPath>
      </defs>

      {/* ── dialog frame ── */}
      <rect x="0" y="0" width={W} height={H} fill={C.ink} />
      <rect x="0" y="0" width={W - 1} height={H - 1} fill={C.hi} />
      <rect x="1" y="1" width={W - 2} height={H - 2} fill={C.shadow} />
      <rect x="1" y="1" width={W - 3} height={H - 3} fill={C.light} />
      <rect x="2" y="2" width={W - 4} height={H - 4} fill={C.face} />

      {/* title bar */}
      <rect x="3" y="3" width={W - 6} height="12" fill={`url(#${id("title")})`} />
      <g transform="translate(6 5)">
        <rect x="0" y="6" width="2" height="2" fill="#1e1433" />
        <rect x="2" y="4" width="2" height="2" fill="#8a5a2b" />
        <rect x="4" y="2" width="2" height="2" fill="#8a5a2b" />
        <rect x="6" y="0" width="2" height="2" fill={C.gold} />
        <rect x="5" y="1" width="4" height="0.8" fill={C.gold} />
        <rect x="6.6" y="-1" width="0.8" height="4" fill={C.gold} />
      </g>
      <T x="18" y="12.3" fontFamily={UI} fontSize="8.5" fontWeight="700" fill="#fff">
        Data Wizard Setup
      </T>
      <Raised x={W - 31} y={4} w={13} h={10} thin />
      <T x={W - 24.5} y="11.8" textAnchor="middle" fontFamily={UI} fontSize="7.5" fontWeight="700" fill={C.ink}>
        ?
      </T>
      <Raised x={W - 17} y={4} w={13} h={10} thin />
      <path d={`M${W - 13.5} 6.5 l5.5 5 m0 -5 l-5.5 5`} stroke={C.ink} strokeWidth="1.4" shapeRendering="auto" />

      {/* ── wizard side banner ── */}
      <g clipPath={`url(#${id("banner")})`}>
        <rect x={BX} y={BY} width={BW} height={BH} fill={`url(#${id("sky")})`} />
        {[
          [12, 26, 1],
          [30, 40, 0],
          [52, 22, 1],
          [92, 27, 0],
          [104, 44, 1],
          [20, 58, 0],
          [76, 20, 0],
          [9, 82, 1],
          [36, 70, 0],
          [66, 36, 0],
        ].map(([x, y, big], i) =>
          big ? (
            <g key={i} className={`tw-twinkle tw-d${i % 3}`}>
              <rect x={x} y={y} width="2" height="2" fill="#fff" />
              <rect x={x - 1.5} y={y + 0.5} width="5" height="1" fill="#fff" opacity="0.55" />
              <rect x={x + 0.5} y={y - 1.5} width="1" height="5" fill="#fff" opacity="0.55" />
            </g>
          ) : (
            <rect key={i} x={x} y={y} width="1" height="1" fill="#fff" opacity="0.75" />
          ),
        )}
        {/* striped synthwave sun behind the wizard */}
        <circle cx={64} cy={floor - 52} r={30} fill={`url(#${id("sun")})`} shapeRendering="auto" />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={30} y={floor - 58 + i * 6.5} width={70} height={1 + i * 0.7} fill="#5d2398" />
        ))}
        {/* grid floor */}
        <rect x={BX} y={floor - 22} width={BW} height={22} fill="#24093f" />
        <g stroke="#ff7ae0" strokeWidth="0.6" opacity="0.75" shapeRendering="auto">
          {[-70, -42, -18, 0, 18, 42, 70, 100].map((o, i) => (
            <line key={i} x1={60 + o * 0.3} y1={floor - 22} x2={60 + o * 1.4} y2={floor} />
          ))}
          {[0, 6, 13].map((o) => (
            <line key={`h${o}`} x1={BX} y1={floor - 22 + o} x2={BX + BW} y2={floor - 22 + o} />
          ))}
        </g>

        {/* the thesis: a bound book lying flat on the grid */}
        <g transform={`translate(9 ${bookY})`}>
          <rect x="2" y="5" width="94" height="10" fill="#f7efd9" />
          <rect x="2" y="7.5" width="94" height="0.6" fill="#d7c8a6" />
          <rect x="2" y="10" width="94" height="0.6" fill="#d7c8a6" />
          <rect x="2" y="12.5" width="94" height="0.6" fill="#d7c8a6" />
          <rect x="0" y="0" width="98" height="7" fill="#1e1433" />
          <rect x="1" y="1" width="96" height="5" fill="#5b2a86" />
          <rect x="1" y="1" width="96" height="1" fill="#8a4fc0" />
          {/* spine, facing us */}
          <rect x="0" y="6" width="98" height="17" fill="#1e1433" />
          <rect x="1" y="7" width="96" height="15" fill="#3a1670" />
          <rect x="3" y="9" width="92" height="0.8" fill={C.gold} />
          <rect x="3" y="19.2" width="92" height="0.8" fill={C.gold} />
          <T x="49" y="17.2" textAnchor="middle" fontFamily={UI} fontSize="6.8" fontWeight="700" letterSpacing="0.2" fill={C.gold}>
            THESIS · 13.03.2025
          </T>
          {/* mortarboard on the cover */}
          <g transform="translate(1 -15) scale(2)">{CAP_RECTS}</g>
        </g>

        {/* the wizard */}
        <g transform={`translate(${wizX} ${wizY})`}>
          <g transform="scale(2.94)">{WIZ_RECTS}</g>
          {/* wand, pivoting in the hand */}
          <g className="tw-wand">
            <line x1="62" y1="68" x2="73" y2="47" stroke="#1e1433" strokeWidth="3.6" shapeRendering="auto" />
            <line x1="62" y1="68" x2="73" y2="47" stroke="#a06a33" strokeWidth="1.8" shapeRendering="auto" />
            <g transform="translate(74 45)">
              <path
                d="M0 -6.5 L1.7 -1.7 L6.5 0 L1.7 1.7 L0 6.5 L-1.7 1.7 L-6.5 0 L-1.7 -1.7 Z"
                fill={C.gold}
                stroke="#1e1433"
                strokeWidth="0.8"
                shapeRendering="auto"
              />
              <rect x="-1" y="-1" width="2" height="2" fill="#fff" />
            </g>
          </g>
        </g>
      </g>
      <rect x={BX + BW} y={BY} width="1" height={BH} fill={C.shadow} />

      {/* ── page content ── */}
      <T x={CX} y={28 + Math.min(mid, 4)} fontFamily={UI} fontSize="9.5" fontWeight="700" fill={C.ink}>
        Extract structured data
      </T>
      <T x={CX} y={38 + Math.min(mid, 4)} fontFamily={UI} fontSize="6.6" fill={C.soft}>
        PDFs, Word &amp; images → validated JSON, in your form.
      </T>

      <g transform={`translate(0 ${mid})`}>
        {/* documents stack */}
        <g>
          {/* receipt photo (JPG) */}
          <g transform={`translate(-1 -6) rotate(-12 ${CX + 20} 104)`}>
            <rect x={CX + 1} y={50} width={36} height={50} fill={C.ink} />
            <rect x={CX + 2} y={51} width={34} height={48} fill="#fff" />
            <rect x={CX + 4} y={53} width={30} height={36} fill="#3b2b5a" />
            <path
              d={`M${CX + 11} 55 h16 v30 l-2 2 l-2 -2 l-2 2 l-2 -2 l-2 2 l-2 -2 l-2 2 l-2 -2 Z`}
              fill="#f5efe2"
              transform={`rotate(7 ${CX + 19} 70)`}
              shapeRendering="auto"
            />
            <Lines x={CX + 14} y={59} w={[9, 7, 10, 6, 8]} gap={4} c="#9a8f7c" />
          </g>
          {/* invoice (DOCX) */}
          <g transform={`translate(1 -2) rotate(7 ${CX + 34} 104)`}>
            <rect x={CX + 20} y={49} width={38} height={52} fill={C.ink} />
            <rect x={CX + 21} y={50} width={36} height={50} fill="#fbfaff" />
            <rect x={CX + 21} y={50} width={36} height={8} fill="#2b5bd7" />
            <T x={CX + 39} y={56.2} textAnchor="middle" fontFamily={MONO} fontSize="5.4" fontWeight="700" fill="#fff">
              DOCX
            </T>
            <Lines x={CX + 24} y={62} w={[18, 12, 22]} />
            <rect x={CX + 24} y={73} width={30} height={14} fill="none" stroke="#b9acd0" strokeWidth="1" />
            <rect x={CX + 24} y={77} width={30} height={1} fill="#b9acd0" />
            <rect x={CX + 24} y={82} width={30} height={1} fill="#b9acd0" />
            <rect x={CX + 42} y={73} width={1} height={14} fill="#b9acd0" />
            <rect x={CX + 40} y={91} width={14} height={2} fill={C.ink} />
          </g>
          {/* PDF in front */}
          <g transform="translate(6 4)">
            <path d={`M${CX + 8} 60 h28 l8 8 v48 h-36 Z`} fill={C.ink} />
            <path d={`M${CX + 9} 61 h26.6 l7.4 7.4 v46.6 h-34 Z`} fill="#fff" />
            <path d={`M${CX + 35.5} 61 v7.5 h7.5`} fill={C.face} stroke={C.ink} strokeWidth="1" />
            <rect x={CX + 5} y={65} width={21} height={10} fill="#e0322b" />
            <rect x={CX + 5} y={75} width={2} height={2} fill="#8f1712" />
            <T x={CX + 15.5} y={72.6} textAnchor="middle" fontFamily={MONO} fontSize="6.6" fontWeight="800" fill="#fff">
              PDF
            </T>
            <Lines x={CX + 12} y={80} w={[26, 20, 28, 14]} />
            <rect x={CX + 12} y={93} width={13} height={10} fill="#ddd0f0" />
            <rect x={CX + 14} y={99} width={9} height={3} fill="#a68fd0" />
            <Lines x={CX + 27} y={94} w={[12, 10, 12]} />
            <rect x={CX + 12} y={107} width={10} height={3} fill="#ffe46b" />
            <rect x={CX + 25} y={107} width={14} height={3} fill="#ffe46b" />
          </g>
          {/* scan beam sweeping the stack */}
          <g clipPath={`url(#${id("docs")})`}>
            <g className="tw-scan">
              <rect x={CX - 2} y={40} width={58} height={4} fill="#ff7ae0" opacity="0.25" />
              <rect x={CX - 2} y={44} width={58} height={1.5} fill="#ff7ae0" opacity="0.9" />
            </g>
          </g>
        </g>

        {/* flow: dots → LLM chip → arrow */}
        <g fill="#7a2fc0">
          {[0, 1].map((i) => (
            <rect key={i} x={CX + 54 + i * 3} y={85} width={2} height={2} className={`tw-dot tw-d${i}`} />
          ))}
        </g>
        <g fill={C.shadow}>
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x={CX + 66 + i * 5} y={73} width={2} height={3} />
              <rect x={CX + 66 + i * 5} y={96} width={2} height={3} />
            </g>
          ))}
        </g>
        <Raised x={CX + 62} y={76} w={26} h={20} fill="#2b1055" />
        <g className="tw-chip">
          <T x={CX + 75} y={88.6} textAnchor="middle" fontFamily={MONO} fontSize="7" fontWeight="800" fill="#ffd7a3">
            LLM
          </T>
        </g>
        <path d={`M${CX + 89} 85 h2 v-3 l4 4 l-4 4 v-3 h-2 Z`} fill="#7a2fc0" />

        {/* JSON form: the generated refining UI */}
        <Raised x={FX} y={44} w={FW} h={80} />
        <rect x={FX + 3} y={47} width={FW - 6} height={10} fill="#2b1055" />
        <T x={FX + 6} y={54.4} fontFamily={MONO} fontSize="6.4" fontWeight="700" fill="#ffd7a3">
          {"{ } invoice.json"}
        </T>
        <T x={FX + FW - 6} y={54.4} textAnchor="end" fontFamily={MONO} fontSize="5.6" fill="#ff7ae0">
          refine ✎
        </T>
        {FIELDS.map((f, i) => {
          const y = 60 + i * 15.5;
          const vx = FX + 50;
          const vw = FW - 55;
          return (
            <g key={f.k}>
              <T x={FX + 6} y={y + 8.8} fontFamily={MONO} fontSize="6" fill={C.soft}>
                {f.k}
              </T>
              <Sunken x={vx} y={y} w={vw} h={13} />
              <T x={vx + 4} y={y + 9.3} fontFamily={MONO} fontSize="6.8" fontWeight="700" fill={C.ink}>
                {f.v}
              </T>
              {/* typing cover + focus ring: only seen while animating */}
              <rect x={vx + 3} y={y + 2} width={vw - 5} height={9} fill="#fff" className={`tw-cover tw-f${i}`} />
              <rect
                x={vx + 0.5}
                y={y + 0.5}
                width={vw - 1}
                height={12}
                fill="none"
                stroke="#d4418e"
                strokeWidth="1"
                className={`tw-focus tw-f${i}`}
              />
            </g>
          );
        })}

        {/* progress + validation status */}
        <Sunken x={CX} y={128} w={88} h={11} fill={C.face} />
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={CX + 3 + i * 8.3} y={130.5} width={6.6} height={6} fill={`url(#${id("prog")})`} />
        ))}
        <rect x={CX + 2} y={130} width={84} height={7} fill={C.face} className="tw-prog" />
        <g className="tw-valid">
          <rect x={FX} y={128} width={FW} height={11} fill="#d9f4e0" />
          <rect x={FX} y={128} width={FW} height={1} fill="#86d6a0" />
          <path d={`M${FX + 4} 133.5 l2 2 l4 -4`} stroke="#13803d" strokeWidth="1.6" fill="none" shapeRendering="auto" />
          <T x={FX + 14} y={136.3} fontFamily={MONO} fontSize="6" fontWeight="700" fill="#13803d">
            valid against JSON Schema
          </T>
        </g>

      </g>

      {/* travelling sparkles: wand → documents, then documents → LLM → form */}
      {sparks.map((p, i) => (
        <g key={i} className={`tw-sp tw-sp${i}`} style={p as React.CSSProperties}>
          <Spark c={i % 2 ? "#ff7ae0" : "#ffe46b"} />
        </g>
      ))}

      {/* resting sparkle near the wand tip in the still frame */}
      <g className="tw-rest">
        <g transform={`translate(${tipX + 9} ${tipY - 9})`}>
          <Spark />
        </g>
        <g transform={`translate(${tipX + 4} ${tipY - 18})`}>
          <rect x="-0.5" y="-0.5" width="1.5" height="1.5" fill="#ff7ae0" />
        </g>
      </g>

      {/* ── wizard buttons ── */}
      <rect x="6" y={H - 26} width={W - 12} height="1" fill={C.shadow} />
      <rect x="6" y={H - 25} width={W - 12} height="1" fill={C.light} />
      <g className="tw-step">
        <T x={CX} y={btnY + 11} fontFamily={UI} fontSize="6.6" fill={C.soft} className="tw-s2">
          Step 2 of 3
        </T>
        <T x={CX} y={btnY + 11} fontFamily={UI} fontSize="6.6" fill={C.soft} className="tw-s3">
          Step 3 of 3 · done
        </T>
      </g>
      <Raised x={200} y={btnY} w={54} h={16} />
      <T x={227.5} y={btnY + 11.5} textAnchor="middle" fontFamily={UI} fontSize="7.5" fill={C.light}>
        &lt; Back
      </T>
      <T x={227} y={btnY + 11} textAnchor="middle" fontFamily={UI} fontSize="7.5" fill="#a093b6">
        &lt; Back
      </T>
      {/* default button: 1px dark outline, presses down */}
      <rect x={256} y={btnY - 1} width={56} height={18} fill={C.ink} />
      <Raised x={257} y={btnY} w={54} h={16} />
      <g className="tw-down">
        <rect x={257} y={btnY} width={54} height={16} fill={C.shadow} />
        <rect x={258} y={btnY + 1} width={53} height={15} fill={C.face} />
      </g>
      <g className="tw-label">
        <T x={284} y={btnY + 11} textAnchor="middle" fontFamily={UI} fontSize="7.5" fill={C.ink} className="tw-next">
          Next &gt;
        </T>
        <T x={284} y={btnY + 11} textAnchor="middle" fontFamily={UI} fontSize="7.5" fontWeight="700" fill={C.ink} className="tw-finish">
          Finish
        </T>
        <rect x={261} y={btnY + 3} width={46} height={10} fill="none" stroke={C.ink} strokeWidth="0.6" strokeDasharray="1 1" />
      </g>
      <Raised x={W - 66} y={btnY} w={58} h={16} />
      <T x={W - 37} y={btnY + 11} textAnchor="middle" fontFamily={UI} fontSize="7.5" fill={C.ink}>
        Cancel
      </T>
    </svg>
  );
};
