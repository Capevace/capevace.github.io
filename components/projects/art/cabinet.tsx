import React, { useId } from "react";
import type { ArtProps } from "./kit";
import "./cabinet.css";

// Cabinet for Laravel: many file sources, one finder. A steel filing cabinet
// whose drawers are Cabinet "sources" (an S3 disk, spatie/media-library, the
// YouTube API) next to Cabinet's dark Finder popup. Each drawer slides open
// and its files fly across into the same folder, where they land as cards
// with unified file types (two different sources, one `Video` type). Then a
// cursor picks two files, hits "Select 2 files" and they get attached to the
// model: $post->gallery.
//
// One shared 9s CSS timeline (transform/opacity only), paused on the
// composed still frame (last drawer open, a video in flight) while inactive.

const MONO = "ui-monospace, 'JetBrains Mono', 'SF Mono', Menlo, Consolas, monospace";
const SANS = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Inter, sans-serif";
const BG = "#070c1a";
const PANEL = "#0d1527";
const LINE = "#1e2a44";
const TEXT = "#e7ecf6";
const MUTED = "#8391ad";
const BLUE = "#3b82f6";
const INK = "#03060e";

export const T = 9;
const REST_AT = 0.5;

const r2 = (n: number) => Math.round(n * 100) / 100;
const pct = (t: number) => `${r2(t * 100)}%`;

/** Opacity on during [a, b) (fractions of the loop), off otherwise */
function show(name: string, ranges: [number, number][]) {
  const stops = [`0%{opacity:${ranges[0][0] === 0 ? 1 : 0}}`];
  for (const [a, b] of ranges) stops.push(`${pct(a)}{opacity:1}`, `${pct(b)}{opacity:0}`);
  return `@keyframes ${name}{${stops.join("")}}`;
}

// ── Layout ──────────────────────────────────────────────────────────────────
const CAB = { x: 16, y: 50, w: 84, dh: 38 };
const drawerTop = (i: number) => CAB.y + 6 + i * CAB.dh;
const FX = 128; // finder
const FW = 250;
const GX = 190; // grid
const GY = 56;
const CW = 56;
const CH = 50;
const cardX = (i: number) => GX + (i % 3) * (CW + 6);
const cardY = (i: number) => GY + Math.floor(i / 3) * (CH + 6);

type Kind = "image" | "pdf" | "video" | "youtube";
const FILES: { name: string; type: string; kind: Kind; drawer: number; fly: number }[] = [
  { name: "facade.webp", type: "Image (WebP)", kind: "image", drawer: 0, fly: 0.1 },
  { name: "floorplan.pdf", type: "Document (PDF)", kind: "pdf", drawer: 0, fly: 0.15 },
  { name: "drone.mp4", type: "Video (mp4)", kind: "video", drawer: 1, fly: 0.31 },
  { name: "Site tour", type: "Video (YouTube)", kind: "youtube", drawer: 2, fly: 0.46 },
];
const FLY = 0.08; // flight time
const DRAWERS = [
  { label: "s3 disk", open: 0.05, close: 0.25 },
  { label: "media-library", open: 0.26, close: 0.41 },
  { label: "youtube api", open: 0.41, close: 0.57 },
];
const SRC = ["s3", "media", "youtube"];
const SEL = [0.625, 0.69]; // cards 0 and 2 get selected
const CONFIRM = 0.765;
const END = 0.955;

const flyCss = () =>
  FILES.map((f, i) => {
    const sx = CAB.x + CAB.w / 2;
    const sy = drawerTop(f.drawer) + 2;
    const ex = cardX(i) + CW / 2;
    const ey = cardY(i) + 18;
    const n = 10;
    const fr: string[] = [];
    for (let k = 0; k <= n; k++) {
      const u = k / n;
      const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
      const x = (ex - sx) * e;
      const y = (ey - sy) * e - 46 * 4 * e * (1 - e);
      const s = 1 + 0.35 * Math.sin(Math.PI * u);
      fr.push(
        `${pct(f.fly + FLY * u)}{transform:translate(${r2(x)}px,${r2(y)}px) rotate(${r2(18 * Math.sin(Math.PI * u))}deg) scale(${r2(s)});opacity:${k === n ? 0 : 1}}`,
      );
    }
    return `@keyframes cb-fly${i}{0%,${pct(f.fly - 0.001)}{transform:translate(0,0);opacity:0}${fr.join("")}100%{transform:translate(${r2(ex - sx)}px,${r2(ey - sy)}px);opacity:0}}`;
  }).join("");

const drawerCss = () =>
  DRAWERS.map(
    (d, i) =>
      `@keyframes cb-dr${i}{0%,${pct(d.open)}{transform:translate(0,0) scale(1)}${pct(d.open + 0.03)},${pct(d.close - 0.02)}{transform:translate(0,7px) scale(1.05)}${pct(d.close + 0.01)},100%{transform:translate(0,0) scale(1)}}` +
      `@keyframes cb-in${i}{0%,${pct(d.open)}{transform:scaleY(0.2)}${pct(d.open + 0.03)},${pct(d.close - 0.02)}{transform:scaleY(1)}${pct(d.close + 0.01)},100%{transform:scaleY(0.2)}}`,
  ).join("");

const CSS = [
  flyCss(),
  drawerCss(),
  ...FILES.map((f, i) =>
    `@keyframes cb-card${i}{0%,${pct(f.fly + FLY - 0.01)}{transform:scale(0);opacity:0}${pct(f.fly + FLY + 0.015)}{transform:scale(1.12);opacity:1}${pct(f.fly + FLY + 0.03)},${pct(END)}{transform:scale(1);opacity:1}${pct(END + 0.03)},100%{transform:scale(1);opacity:0}}`,
  ),
  ...FILES.map((_, i) => show(`cb-ghost${i}`, [[0, FILES[i].fly + FLY + 0.01], [END + 0.03, 1]])),
  show("cb-sel0", [[SEL[0], END]]),
  show("cb-sel2", [[SEL[1], END]]),
  show("cb-btn0", [[0, SEL[0]], [END, 1]]),
  show("cb-btn1", [[SEL[0], SEL[1]]]),
  show("cb-btn2", [[SEL[1], END]]),
  show("cb-count0", [[0, 0.18], [END + 0.03, 1]]),
  show("cb-count2", [[0.18, 0.38]]),
  show("cb-count3", [[0.38, 0.54]]),
  show("cb-count4", [[0.54, END + 0.03]]),
  `@keyframes cb-press{0%,${pct(CONFIRM - 0.005)}{transform:translate(0,0)}${pct(CONFIRM)},${pct(CONFIRM + 0.02)}{transform:translate(1px,1px)}${pct(CONFIRM + 0.025)},100%{transform:translate(0,0)}}`,
  `@keyframes cb-toast{0%,${pct(CONFIRM + 0.02)}{transform:translate(0,30px);opacity:0}${pct(CONFIRM + 0.05)}{transform:translate(0,-2px);opacity:1}${pct(CONFIRM + 0.07)},${pct(END)}{transform:translate(0,0);opacity:1}${pct(END + 0.02)},100%{transform:translate(0,30px);opacity:0}}`,
  // cursor: in from the bottom, click card 0, card 2, then the button
  (() => {
    const c0 = { x: cardX(0) + 40, y: cardY(0) + 22 };
    const c2 = { x: cardX(2) + 38, y: cardY(2) + 24 };
    const b = { x: FX + FW - 26, y: 18 };
    const home = { x: 300, y: 200 };
    const at = (p: { x: number; y: number }) => `transform:translate(${p.x}px,${p.y}px)`;
    return (
      `@keyframes cb-cursor{0%,57%{${at(home)};opacity:0}58%{opacity:1}${pct(SEL[0] - 0.012)}{${at(c0)}}${pct(SEL[0])}{transform:translate(${c0.x + 1}px,${c0.y + 1}px)}` +
      `${pct(SEL[0] + 0.012)}{${at(c0)}}${pct(SEL[1] - 0.012)}{${at(c2)}}${pct(SEL[1])}{transform:translate(${c2.x + 1}px,${c2.y + 1}px)}` +
      `${pct(SEL[1] + 0.012)}{${at(c2)}}${pct(CONFIRM - 0.012)}{${at(b)}}${pct(CONFIRM)}{transform:translate(${b.x + 1}px,${b.y + 1}px)}` +
      `${pct(CONFIRM + 0.02)}{${at(b)};opacity:1}${pct(0.9)}{transform:translate(${b.x + 30}px,${b.y + 120}px);opacity:0}100%{${at(home)};opacity:0}}`
    );
  })(),
].join("");

// ── Pieces ──────────────────────────────────────────────────────────────────

/** Pixel file icon (16×20) centred on (0,0) */
const FileIcon: React.FC<{ kind: Kind }> = ({ kind }) => {
  const c = { image: "#38bdf8", pdf: "#f87171", video: "#a78bfa", youtube: "#ef4444" }[kind];
  return (
    <g shapeRendering="crispEdges">
      <rect x={-7} y={-9} width={16} height={20} fill={INK} />
      <path d="M-8 -10 h11 l5 5 v15 h-16 z" fill="#f5f7fb" stroke={INK} strokeWidth={1} />
      <path d="M3 -10 v5 h5" fill="#cbd3e1" stroke={INK} strokeWidth={1} />
      <rect x={-6} y={-3} width={12} height={9} fill={c} />
      {kind === "image" && <path d="M-6 6 l4 -5 l3 3 l2 -2 l3 4 z" fill="#0f5132" />}
      {kind === "pdf" && (
        <text x={0} y={3.6} fontFamily={MONO} fontSize={4.6} fontWeight={800} fill="#fff" textAnchor="middle">
          PDF
        </text>
      )}
      {(kind === "video" || kind === "youtube") && <path d="M-2 -1 v5 l4.5 -2.5 z" fill="#fff" />}
    </g>
  );
};

/** Card thumbnail art, 52×28 at (x, y) */
const Thumb: React.FC<{ kind: Kind; x: number; y: number; id: (n: string) => string }> = ({ kind, x, y, id }) => {
  const w = CW - 4;
  const h = 28;
  if (kind === "image")
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id("dusk")})`} />
        {/* glass tower with lit floors */}
        <rect x={x + 16} y={y + 5} width={20} height={23} fill="#1c2b4a" />
        {[0, 1, 2, 3, 4].map((r) => (
          <g key={r}>
            <rect x={x + 15} y={y + 6 + r * 4.4} width={22} height={1.2} fill="#4d7c3a" />
            <rect x={x + 17} y={y + 7.6 + r * 4.4} width={18} height={2} fill={r % 2 ? "#f6c56b" : "#7fa6d9"} opacity={0.9} />
          </g>
        ))}
        <rect x={x + 4} y={y + 14} width={9} height={14} fill="#263656" />
        <rect x={x + 39} y={y + 11} width={9} height={17} fill="#263656" />
      </g>
    );
  if (kind === "pdf")
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} fill="#eef3fb" />
        <g fill="none" stroke="#2b5fb4" strokeWidth={0.8}>
          <rect x={x + 8} y={y + 4} width={36} height={20} />
          <path d={`M${x + 22} ${y + 4} v10 h-14 M${x + 22} ${y + 18} v6 M${x + 32} ${y + 4} v20 M${x + 32} ${y + 13} h12`} />
        </g>
        <path d={`M${x + 22} ${y + 14} a4 4 0 0 1 4 4`} fill="none" stroke="#2b5fb4" strokeWidth={0.6} />
      </g>
    );
  if (kind === "video")
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} fill="#3f6b35" />
        <path d={`M${x} ${y + 18} q14 -8 26 -2 t26 -4 v16 h-52 z`} fill="#58864a" />
        <rect x={x + 6} y={y + 6} width={12} height={8} fill="#c9b48a" />
        <rect x={x + 30} y={y + 4} width={14} height={7} fill="#a9a39a" />
        <circle cx={x + w / 2} cy={y + h / 2} r={6} fill="#000" opacity={0.55} />
        <path d={`M${x + w / 2 - 2} ${y + h / 2 - 3.4} v6.8 l5.6 -3.4 z`} fill="#fff" />
        <text x={x + w - 2} y={y + h - 2} fontFamily={MONO} fontSize={4} fill="#fff" textAnchor="end">
          0:42
        </text>
      </g>
    );
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="#1b1d24" />
      <rect x={x} y={y + 18} width={w} height={10} fill="#2a2f3a" />
      <rect x={x + 6} y={y + 9} width={14} height={13} fill="#3d4658" />
      <rect x={x + 30} y={y + 6} width={16} height={16} fill="#3d4658" />
      <rect x={x + w / 2 - 8} y={y + h / 2 - 5.5} width={16} height={11} rx={3} fill="#ef4444" />
      <path d={`M${x + w / 2 - 2} ${y + h / 2 - 3} v6 l5 -3 z`} fill="#fff" />
    </g>
  );
};

/** Small sidebar glyphs */
const Glyph: React.FC<{ k: string; x: number; y: number; c: string }> = ({ k, x, y, c }) => (
  <g transform={`translate(${x} ${y})`} fill="none" stroke={c} strokeWidth={0.8}>
    {k === "post" && <path d="M0 0 h6 v7 h-6 z M1.5 2 h3 M1.5 4 h3" />}
    {k === "photo" && <path d="M0 0.5 h7 v6 h-7 z M0.5 6 l2 -2.5 l1.6 1.4 l1.2 -1 l1.6 2" />}
    {k === "video" && <path d="M0 1 h5 v5 h-5 z M5 2.5 l2 -1.2 v4.4 l-2 -1.2" />}
    {k === "doc" && <path d="M0.5 0 h4 l2 2 v5 h-6 z M2 4 h3" />}
    {k === "scan" && <path d="M0 2 v-2 h2 M5 0 h2 v2 M7 5 v2 h-2 M2 7 h-2 v-2 M3.5 2 l2 1 v2 l-2 1 l-2 -1 v-2 z" />}
  </g>
);

const Cursor: React.FC = () => (
  <path
    d="M0 0v11h1v-1h1v-1h1v2h1v2h2v-2h-1v-2h-1v-1h3v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1z"
    fill="#fff"
    stroke={INK}
    strokeWidth={0.8}
    shapeRendering="crispEdges"
  />
);

export const CabinetArt: React.FC<ArtProps> = ({ active, aspect }) => {
  const tall = aspect < 1.9;
  const vb = tall ? "0 -12 384 216" : "0 0 384 192";
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (n: string) => `cb-${n}-${uid}`;

  return (
    <svg
      key={active ? "on" : "off"}
      viewBox={vb}
      preserveAspectRatio="xMidYMid slice"
      className={`cb-root absolute inset-0 w-full h-full block${active ? " cb-on" : ""}`}
      style={{ "--cb-t": `${T}s`, "--cb-d": `${-REST_AT * T}s` } as React.CSSProperties}
      role="img"
      aria-label="Cabinet for Laravel: a filing cabinet whose drawers are file sources (an S3 disk, spatie/media-library and the YouTube API) opens drawer by drawer, and the files fly into one Finder folder as cards with unified types like Image, Document and Video; two files are selected and attached to the model as $post->gallery"
    >
      <style>{CSS}</style>
      <defs>
        <pattern id={id("grid")} width={12} height={12} patternUnits="userSpaceOnUse">
          <rect x={5.5} y={5.5} width={1} height={1} fill="#1a2540" />
        </pattern>
        <linearGradient id={id("dusk")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b4a86" />
          <stop offset="0.65" stopColor="#e0937a" />
          <stop offset="1" stopColor="#f3c58d" />
        </linearGradient>
        <linearGradient id={id("steel")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#56688f" />
          <stop offset="0.5" stopColor="#7184ad" />
          <stop offset="1" stopColor="#4c5d82" />
        </linearGradient>
      </defs>

      <rect x={-10} y={-20} width={410} height={240} fill={BG} />
      <rect x={-10} y={-20} width={410} height={240} fill={`url(#${id("grid")})`} />
      <ellipse cx={58} cy={182} rx={64} ry={8} fill="#000" opacity={0.45} />

      {/* wordmark */}
      <text x={14} y={22} fontFamily={SANS} fontSize={15} fontWeight={800} fill={TEXT} letterSpacing={-0.4}>
        Cabinet
      </text>
      <text x={15} y={33} fontFamily={MONO} fontSize={6.2} fill={MUTED}>
        for <tspan fill="#f9322c" fontWeight={700}>Laravel</tspan>
      </text>

      {/* ── the filing cabinet ───────────────────────────────── */}
      <g>
        {/* little plant on top */}
        <g shapeRendering="crispEdges">
          <rect x={80} y={CAB.y - 9} width={10} height={9} fill="#b45f3c" stroke={INK} strokeWidth={0.8} />
          <rect x={79} y={CAB.y - 10} width={12} height={2} fill="#c97a52" stroke={INK} strokeWidth={0.6} />
          <path d={`M85 ${CAB.y - 10} q-8 -4 -7 -12 q5 3 7 11 q0 -11 5 -15 q3 8 -4 15 q6 -6 11 -6 q-2 6 -11 7`} fill="#34a853" stroke={INK} strokeWidth={0.7} />
        </g>
        <rect x={CAB.x + 3} y={CAB.y + 3} width={CAB.w} height={CAB.dh * 3 + 12} fill={INK} />
        <rect x={CAB.x} y={CAB.y} width={CAB.w} height={CAB.dh * 3 + 12} fill={`url(#${id("steel")})`} stroke={INK} strokeWidth={1.2} />
        <rect x={CAB.x + 1} y={CAB.y + 1} width={CAB.w - 2} height={3} fill="#9aaad0" />
        <rect x={CAB.x + 4} y={CAB.y + CAB.dh * 3 + 6} width={CAB.w - 8} height={5} fill="#2c3854" />
        {DRAWERS.map((d, i) => {
          const y = drawerTop(i);
          const fx = CAB.x + 5;
          const fw = CAB.w - 10;
          const fh = CAB.dh - 4;
          return (
            <g key={i}>
              {/* interior: dark gap with hanging folder tabs, revealed when open */}
              <rect x={fx} y={y} width={fw} height={fh} fill="#111827" />
              <g className={`cb-in${i}`}>
                {[0, 1, 2, 3, 4, 5].map((k) => (
                  <rect
                    key={k}
                    x={fx + 6 + k * 11}
                    y={y + 1 + (k % 2) * 2}
                    width={9}
                    height={8 - (k % 2) * 2}
                    fill={["#facc15", "#60a5fa", "#f472b6", "#4ade80", "#fb923c", "#a78bfa"][(k + i * 2) % 6]}
                    stroke={INK}
                    strokeWidth={0.6}
                  />
                ))}
              </g>
              {/* drawer front */}
              <g className={`cb-dr${i}`}>
                <rect x={fx} y={y} width={fw} height={fh} fill="#6f82ab" stroke={INK} strokeWidth={1} />
                <rect x={fx + 1} y={y + 1} width={fw - 2} height={2} fill="#9fb0d6" />
                <rect x={fx + 1} y={y + fh - 3} width={fw - 2} height={2} fill="#4f6088" />
                {/* label holder */}
                <rect x={fx + 10} y={y + 6} width={fw - 20} height={11} fill="#3a4767" stroke={INK} strokeWidth={0.7} />
                <rect x={fx + 12} y={y + 7.5} width={fw - 24} height={8} fill="#f4efe1" />
                <text x={fx + fw / 2} y={y + 13.3} fontFamily={MONO} fontSize={5.4} fontWeight={700} fill="#22304f" textAnchor="middle">
                  {d.label}
                </text>
                {/* handle */}
                <rect x={fx + fw / 2 - 11} y={y + 22} width={22} height={5} rx={2.5} fill="#2c3854" stroke={INK} strokeWidth={0.8} />
                <rect x={fx + fw / 2 - 9} y={y + 22.6} width={18} height={1.4} rx={0.7} fill="#a8b6d6" />
              </g>
            </g>
          );
        })}
      </g>

      {/* ── Cabinet's Finder popup ─────────────────────────── */}
      <g>
        <rect x={FX + 3} y={11} width={FW} height={172} rx={4} fill={INK} />
        <rect x={FX} y={8} width={FW} height={172} rx={4} fill={PANEL} stroke="#2a3756" strokeWidth={1} />
        <text x={FX + 8} y={21} fontFamily={SANS} fontSize={7.6} fontWeight={700} fill={TEXT}>
          Select files
        </text>
        <text x={FX + FW - 64} y={20.6} fontFamily={SANS} fontSize={4.6} fill={MUTED} textAnchor="end">
          Max: 2
        </text>
        <g className="cb-press">
          <rect x={FX + FW - 60} y={12} width={54} height={12} rx={2.5} fill={BLUE} />
          <g fontFamily={SANS} fontSize={5.4} fontWeight={700} fill="#fff">
            <text className="cb-btn0" x={FX + FW - 33} y={19.8} textAnchor="middle" opacity={0.6}>
              Select files
            </text>
            <text className="cb-btn1" x={FX + FW - 33} y={19.8} textAnchor="middle">
              Select 1 file ✓
            </text>
            <text className="cb-btn2" x={FX + FW - 33} y={19.8} textAnchor="middle">
              Select 2 files ✓
            </text>
          </g>
        </g>
        <line x1={FX} x2={FX + FW} y1={29.5} y2={29.5} stroke={LINE} />

        {/* sidebar */}
        <line x1={FX + 56.5} x2={FX + 56.5} y1={30} y2={180} stroke={LINE} />
        <text x={FX + 6} y={38} fontFamily={SANS} fontSize={4.2} fill="#55627e">
          Places
        </text>
        {[
          ["post", "Post #12"],
          ["photo", "Gallery"],
          ["video", "Videos"],
          ["doc", "Documents"],
          ["scan", "3D Scans"],
        ].map(([k, label], i) => {
          const y = 43 + i * 13;
          const on = i === 1;
          return (
            <g key={k}>
              {on && <rect x={FX + 4} y={y - 1} width={49} height={10} rx={2} fill="#17223b" />}
              <Glyph k={k} x={FX + 8} y={y + 0.5} c={on ? "#7fb0ff" : MUTED} />
              <text x={FX + 19} y={y + 6.4} fontFamily={SANS} fontSize={5.2} fontWeight={on ? 700 : 400} fill={on ? "#9cc2ff" : "#c3cbe0"}>
                {label}
              </text>
            </g>
          );
        })}

        {/* breadcrumb */}
        <text x={GX} y={42} fontFamily={SANS} fontSize={5.2} fill={MUTED}>
          Post #12 <tspan fill="#4a5670">›</tspan> <tspan fill={TEXT}>Gallery</tspan>
        </text>
        <g fontFamily={SANS} fontSize={4.8} fill={MUTED}>
          <text className="cb-count0" x={FX + FW - 8} y={42} textAnchor="end">
            empty
          </text>
          <text className="cb-count2" x={FX + FW - 8} y={42} textAnchor="end">
            2 files
          </text>
          <text className="cb-count3" x={FX + FW - 8} y={42} textAnchor="end">
            3 files
          </text>
          <text className="cb-count4" x={FX + FW - 8} y={42} textAnchor="end">
            4 files · 3 sources
          </text>
        </g>
        <line x1={FX + 57} x2={FX + FW} y1={47.5} y2={47.5} stroke={LINE} />

        {/* the grid: dashed slots, cards pop in as files land */}
        {FILES.map((f, i) => {
          const x = cardX(i);
          const y = cardY(i);
          return (
            <g key={f.name}>
              <rect className={`cb-ghost${i}`} x={x + 0.5} y={y + 0.5} width={CW - 1} height={CH - 1} rx={2.5} fill="none" stroke="#24314f" strokeDasharray="2 2" />
              <g className={`cb-card${i}`}>
                <rect x={x} y={y} width={CW} height={CH} rx={2.5} fill="#111b30" stroke="#24314f" />
                <Thumb kind={f.kind} x={x + 2} y={y + 2} id={id} />
                {/* which source (drawer) it came from */}
                <rect x={x + 4} y={y + 4} width={SRC[f.drawer].length * 3 + 4} height={6.5} rx={1.5} fill="#070c1a" opacity={0.8} />
                <text x={x + 6} y={y + 8.9} fontFamily={MONO} fontSize={4.4} fill="#cbd5e1">
                  {SRC[f.drawer]}
                </text>
                <text x={x + 3} y={y + 38} fontFamily={SANS} fontSize={5.2} fontWeight={700} fill={TEXT}>
                  {f.name}
                </text>
                <text x={x + 3} y={y + 45.5} fontFamily={SANS} fontSize={4.4} fill={MUTED}>
                  {f.type}
                </text>
                {(i === 0 || i === 2) && (
                  <g className={`cb-sel${i}`}>
                    <rect x={x - 0.5} y={y - 0.5} width={CW + 1} height={CH + 1} rx={3} fill="none" stroke={BLUE} strokeWidth={1.6} />
                    <circle cx={x + CW - 6} cy={y + 6} r={4} fill={BLUE} stroke="#fff" strokeWidth={0.7} />
                    <path d={`M${x + CW - 8} ${y + 6} l1.5 1.6 l2.8 -3`} fill="none" stroke="#fff" strokeWidth={1} />
                  </g>
                )}
              </g>
            </g>
          );
        })}
        {/* upload tile */}
        <g>
          <rect x={cardX(4) + 0.5} y={cardY(4) + 0.5} width={CW - 1} height={CH - 1} rx={2.5} fill="none" stroke="#2c3b5e" strokeDasharray="3 2" />
          <path d={`M${cardX(4) + CW / 2} ${cardY(4) + 15} v12 M${cardX(4) + CW / 2 - 5} ${cardY(4) + 20} l5 -5 l5 5`} fill="none" stroke={MUTED} strokeWidth={1.2} />
          <text x={cardX(4) + CW / 2} y={cardY(4) + 38} fontFamily={SANS} fontSize={4.6} fill={MUTED} textAnchor="middle">
            Upload
          </text>
        </g>

        {/* attached toast */}
        <g className="cb-toast">
          <rect x={GX - 2} y={150} width={178} height={22} rx={3} fill="#04110b" />
          <rect x={GX - 4} y={148} width={178} height={22} rx={3} fill="#0f2a1d" stroke="#22c55e" strokeWidth={1} />
          <circle cx={GX + 6} cy={159} r={4.2} fill="#22c55e" />
          <path d={`M${GX + 3.8} 159 l1.6 1.7 l3 -3.4`} fill="none" stroke="#04110b" strokeWidth={1.2} />
          <text x={GX + 14} y={157} fontFamily={SANS} fontSize={5.2} fontWeight={700} fill="#bbf7d0">
            2 files attached to Post #12
          </text>
          <text x={GX + 14} y={165} fontFamily={MONO} fontSize={5.2} fill="#86efac">
            $post-&gt;gallery
          </text>
        </g>
      </g>

      {/* files in flight (from each drawer to its card) */}
      {FILES.map((f, i) => (
        <g key={f.name} className={`cb-fly${i}`}>
          <g transform={`translate(${CAB.x + CAB.w / 2} ${drawerTop(f.drawer) + 2})`}>
            <FileIcon kind={f.kind} />
          </g>
        </g>
      ))}

      <g className="cb-cursor">
        <Cursor />
      </g>
    </svg>
  );
};
