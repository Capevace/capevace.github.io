import React from "react";
import type { ArtProps } from "./kit";

// Optiwire: a comic strip about optimistic UI. A ♥ like button flips the
// instant it's clicked (41 → 42) while a little request envelope crawls
// through a long serpentine copper "delay line" to a beige Win98 server.
// Act 1: lightning ZAPs the wire, the like rolls back (◀◀ 42 → 41).
// Act 2: the request arrives, the server agrees (200 ✓), it sticks.
// Act 3: un-like, instant again, confirmed. Loop returns to 41 / unliked.
//
// The scene is a 400×200 SVG; the 16:9 explorer pane crops ~22 units from
// each side (slice), so everything important lives inside x 24…376.
// Still frame (inactive): the optimistic moment (liked, 42, INSTANT!, the
// envelope halfway along the wire, the server still thinking).

const T = 11; // loop length (s)
const p = (t: number) => `${+((Math.max(0, Math.min(T, t)) / T) * 100).toFixed(3)}%`;
const E = 0.06; // short edge for hard-ish state flips

type Frame = [number, string];
const kf = (name: string, frames: Frame[]) =>
  `@keyframes ${name}{${frames.map(([t, css]) => `${p(t)}{${css}}`).join("")}}`;

/** Opacity steps: visible inside [a, b) intervals (soft edges). */
const show = (name: string, spans: [number, number][], on = 1, off = 0) => {
  const f: Frame[] = [[0, `opacity:${spans[0][0] <= 0 ? on : off}`]];
  for (const [a, b] of spans) {
    if (a > 0) f.push([a - E, `opacity:${off}`], [a, `opacity:${on}`]);
    f.push([b - E, `opacity:${on}`], [b, `opacity:${off}`]);
  }
  f.push([T, `opacity:${spans[spans.length - 1][1] > T ? on : off}`]);
  return kf(name, f);
};

/** Pop in (overshoot) at a, hold, fade out at b. Use with fill-box origin. */
const pop = (name: string, spans: [number, number][], rot = 0) => {
  const r = rot ? ` rotate(${rot}deg)` : "";
  const f: Frame[] = [[0, `opacity:0;transform:scale(.2)${r}`]];
  for (const [a, b] of spans) {
    f.push(
      [a - 0.01, `opacity:0;transform:scale(.2)${r}`],
      [a + 0.12, `opacity:1;transform:scale(1.18)${r}`],
      [a + 0.24, `opacity:1;transform:scale(1)${r}`],
      [b - 0.2, `opacity:1;transform:scale(1)${r}`],
      [b, `opacity:0;transform:scale(.9)${r}`],
    );
  }
  f.push([T, `opacity:0;transform:scale(.2)${r}`]);
  return kf(name, f);
};

// ── the copper delay line ───────────────────────────────────────────────────
const WIRE: [number, number][] = [
  [150, 131], [166, 131], [166, 62], [184, 62], [184, 150], [202, 150], [202, 62],
  [220, 62], [220, 150], [238, 150], [238, 62], [256, 62], [256, 131], [291, 131],
];
const SEG = WIRE.slice(1).map((q, i) => Math.hypot(q[0] - WIRE[i][0], q[1] - WIRE[i][1]));
const LEN = SEG.reduce((a, b) => a + b, 0);
const at = (d: number): [number, number] => {
  let rest = Math.max(0, Math.min(LEN, d));
  for (let i = 0; i < SEG.length; i++) {
    if (rest <= SEG[i]) {
      const k = rest / SEG[i];
      const [x0, y0] = WIRE[i];
      const [x1, y1] = WIRE[i + 1];
      return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
    }
    rest -= SEG[i];
  }
  return WIRE[WIRE.length - 1];
};
const WIRE_D = "M" + WIRE.map(([x, y]) => `${x} ${y}`).join("L");

/** Translate an envelope along the wire from distance d0 to d1 during [t0, t1]. */
const travel = (name: string, t0: number, t1: number, d0: number, d1: number, fadeOut = 0.08) => {
  const tr = ([x, y]: [number, number]) => `transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  const dir = Math.sign(d1 - d0);
  const stops: number[] = [d0];
  let acc = 0;
  const corners: number[] = [];
  for (const s of SEG) {
    acc += s;
    if ((acc - d0) * dir > 0 && (d1 - acc) * dir > 0) corners.push(acc);
  }
  if (dir < 0) corners.reverse();
  stops.push(...corners, d1);
  const f: Frame[] = [
    [0, `opacity:0;${tr(at(d0))}`],
    [t0 - 0.01, `opacity:0;${tr(at(d0))}`],
  ];
  for (const d of stops) f.push([t0 + ((d - d0) / (d1 - d0)) * (t1 - t0), `opacity:1;${tr(at(d))}`]);
  f.push([t1 + fadeOut, `opacity:0;${tr(at(d1))}`], [T, `opacity:0;${tr(at(d1))}`]);
  return kf(name, f);
};

// ── timeline (seconds) ──────────────────────────────────────────────────────
const ZAP_D = 347; // where the lightning hits (on the 3rd vertical run)
const ZAP_AT = at(ZAP_D);
const t1 = { press: 0.6, on: 0.7, send: 0.8, zap: 2.05, back: 2.7 };
const t2 = { press: 4.0, on: 4.1, send: 4.2, arrive: 6.3, home: 7.0 };
const t3 = { press: 8.2, off: 8.3, send: 8.4, arrive: 10.4 };
const LIKED: [number, number][] = [[t1.on, t1.back], [t2.on, t3.off]];
const UNLIKED: [number, number][] = [[0, t1.on], [t1.back, t2.on], [t3.off, T + E]];
const PRESSES = [t1.press, t2.press, t3.press];

const CSS = [
  `.ow-root text{font-family:"Arial Black","Archivo Black",Impact,system-ui,sans-serif;font-weight:900}`,
  `.ow-root .ow-mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-weight:700}`,
  `.ow-fb{transform-box:fill-box;transform-origin:center}`,
  `.ow-anim{opacity:0}`, // animated-only parts are hidden in the still frame
  `.ow-on .ow-still{opacity:0}`,
  `.ow-on .ow-a{animation-duration:${T}s;animation-iteration-count:infinite;animation-timing-function:linear;animation-fill-mode:both}`,
  // liked / unliked button state
  show("ow-k-liked", LIKED),
  show("ow-k-unliked", UNLIKED),
  `.ow-on .ow-liked{animation-name:ow-k-liked}.ow-on .ow-unliked{animation-name:ow-k-unliked}`,
  // counter digits roll: 42 drops in from above, 41 rewinds back in
  kf("ow-k-42", [
    [0, "opacity:0;transform:translateY(-10px)"],
    [t1.on - 0.01, "opacity:0;transform:translateY(-10px)"], [t1.on + 0.12, "opacity:1;transform:none"],
    [t1.back - 0.01, "opacity:1;transform:none"], [t1.back + 0.14, "opacity:0;transform:translateY(-10px)"],
    [t2.on - 0.01, "opacity:0;transform:translateY(-10px)"], [t2.on + 0.12, "opacity:1;transform:none"],
    [t3.off - 0.01, "opacity:1;transform:none"], [t3.off + 0.12, "opacity:0;transform:translateY(10px)"],
    [T, "opacity:0;transform:translateY(10px)"],
  ]),
  kf("ow-k-41", [
    [0, "opacity:1;transform:none"],
    [t1.on - 0.01, "opacity:1;transform:none"], [t1.on + 0.12, "opacity:0;transform:translateY(10px)"],
    [t1.back - 0.01, "opacity:0;transform:translateY(10px)"], [t1.back + 0.14, "opacity:1;transform:none"],
    [t2.on - 0.01, "opacity:1;transform:none"], [t2.on + 0.12, "opacity:0;transform:translateY(10px)"],
    [t3.off - 0.01, "opacity:0;transform:translateY(-10px)"], [t3.off + 0.12, "opacity:1;transform:none"],
    [T, "opacity:1;transform:none"],
  ]),
  `.ow-on .ow-n42{animation-name:ow-k-42}.ow-on .ow-n41{animation-name:ow-k-41}`,
  // button squish + cursor press
  kf("ow-k-press", [
    [0, "transform:none"],
    ...PRESSES.flatMap((t): Frame[] => [
      [t - 0.01, "transform:none"], [t + 0.07, "transform:scale(.88)"], [t + 0.2, "transform:scale(1.06)"], [t + 0.32, "transform:none"],
    ]),
    [T, "transform:none"],
  ]),
  `.ow-on .ow-btn{animation-name:ow-k-press}`,
  kf("ow-k-cursor", [
    [0, "transform:translate(28px,24px)"],
    ...PRESSES.flatMap((t): Frame[] => [
      [t - 0.45, "transform:translate(28px,24px)"], [t - 0.06, "transform:none"],
      [t + 0.06, "transform:translate(1px,1px) scale(.85)"], [t + 0.18, "transform:none"],
      [t + 0.9, "transform:none"], [t + 1.4, "transform:translate(28px,24px)"],
    ]),
    [T, "transform:translate(28px,24px)"],
  ]),
  `.ow-on .ow-cursor{animation-name:ow-k-cursor}`,
  kf("ow-k-ring", [
    [0, "opacity:0;transform:scale(.3)"],
    ...PRESSES.flatMap((t): Frame[] => [
      [t + 0.05, "opacity:0;transform:scale(.3)"], [t + 0.1, "opacity:1;transform:scale(.5)"], [t + 0.5, "opacity:0;transform:scale(1.6)"],
    ]),
    [T, "opacity:0;transform:scale(1.6)"],
  ]),
  `.ow-on .ow-ring{animation-name:ow-k-ring}`,
  // INSTANT! burst on every click
  pop("ow-k-instant", [[t1.on, t1.on + 1.1], [t2.on, t2.on + 1.2], [t3.off, t3.off + 1.1]], -8),
  `.ow-on .ow-instant{animation-name:ow-k-instant}`,
  // "syncing…" pending label while a request is in flight
  show("ow-k-sync", [[t1.send, t1.zap], [t2.send, t2.home], [t3.send, t3.arrive]]),
  `.ow-on .ow-sync{animation-name:ow-k-sync}`,
  // envelopes
  travel("ow-k-pkt1", t1.send, t1.zap, 0, ZAP_D, 0.03),
  travel("ow-k-pkt2", t2.send, t2.arrive, 0, LEN),
  travel("ow-k-ret2", t2.arrive + 0.1, t2.home, LEN, 0),
  travel("ow-k-pkt3", t3.send, t3.arrive, 0, LEN),
  `.ow-on .ow-pkt1{animation-name:ow-k-pkt1}.ow-on .ow-pkt2{animation-name:ow-k-pkt2}`,
  `.ow-on .ow-ret2{animation-name:ow-k-ret2}.ow-on .ow-pkt3{animation-name:ow-k-pkt3}`,
  // the zap: bolt flicker, ZAP! burst, broken wire, shards
  kf("ow-k-bolt", [
    [0, "opacity:0"], [t1.zap - 0.12, "opacity:0"], [t1.zap - 0.06, "opacity:1"], [t1.zap + 0.02, "opacity:.15"],
    [t1.zap + 0.08, "opacity:1"], [t1.zap + 0.16, "opacity:.3"], [t1.zap + 0.24, "opacity:1"], [t1.zap + 0.5, "opacity:1"],
    [t1.zap + 0.62, "opacity:0"], [T, "opacity:0"],
  ]),
  `.ow-on .ow-bolt{animation-name:ow-k-bolt}`,
  pop("ow-k-zap", [[t1.zap, t1.zap + 1.2]], 6),
  `.ow-on .ow-zap{animation-name:ow-k-zap}`,
  show("ow-k-break", [[t1.zap, t2.press - 0.2]]),
  `.ow-on .ow-break{animation-name:ow-k-break}`,
  kf("ow-k-shard", [
    [0, "opacity:0;transform:none"], [t1.zap - 0.01, "opacity:0;transform:none"], [t1.zap, "opacity:1;transform:none"],
    [t1.zap + 0.55, "opacity:0;transform:translate(var(--dx),var(--dy)) rotate(160deg)"], [T, "opacity:0;transform:none"],
  ]),
  `.ow-on .ow-shard{animation-name:ow-k-shard}`,
  // rollback: VHS-style rewind stamp, card jitter + scanline, error dialog
  pop("ow-k-rewind", [[t1.back - 0.05, t1.back + 1.1]], -9),
  `.ow-on .ow-rewind{animation-name:ow-k-rewind}`,
  kf("ow-k-jitter", [
    [0, "transform:none"], [t1.back - 0.1, "transform:none"], [t1.back - 0.05, "transform:translateX(-3px)"],
    [t1.back + 0.02, "transform:translateX(3px)"], [t1.back + 0.09, "transform:translateX(-2px)"], [t1.back + 0.16, "transform:translateX(2px)"],
    [t1.back + 0.24, "transform:none"], [T, "transform:none"],
  ]),
  `.ow-on .ow-jitter{animation-name:ow-k-jitter}`,
  kf("ow-k-scan", [
    [0, "opacity:0;transform:translateY(0)"], [t1.back - 0.06, "opacity:0;transform:translateY(0)"],
    [t1.back - 0.05, "opacity:.85;transform:translateY(0)"], [t1.back + 0.45, "opacity:.85;transform:translateY(116px)"],
    [t1.back + 0.46, "opacity:0;transform:translateY(116px)"], [T, "opacity:0;transform:translateY(116px)"],
  ]),
  `.ow-on .ow-scan{animation-name:ow-k-scan}`,
  pop("ow-k-err", [[t1.back + 0.15, t2.press - 0.15]]),
  `.ow-on .ow-err{animation-name:ow-k-err}`,
  // server: LCD, speech bubble, confirmations
  show("ow-k-lcd-wait", [[0, t2.arrive], [t2.arrive + 1.4, t3.arrive], [t3.arrive + 0.6, T + E]]),
  show("ow-k-lcd-ok", [[t2.arrive, t2.arrive + 1.4]]),
  show("ow-k-lcd-ok41", [[t3.arrive, t3.arrive + 0.6]]),
  `.ow-on .ow-lcd-wait{animation-name:ow-k-lcd-wait}.ow-on .ow-lcd-ok{animation-name:ow-k-lcd-ok}.ow-on .ow-lcd-ok41{animation-name:ow-k-lcd-ok41}`,
  pop("ow-k-agree", [[t2.arrive, t2.arrive + 1.5], [t3.arrive, t3.arrive + 0.6]], 4),
  `.ow-on .ow-agree{animation-name:ow-k-agree}`,
  pop("ow-k-confirmed", [[t2.home, t2.home + 1.0]], -4),
  `.ow-on .ow-confirmed{animation-name:ow-k-confirmed}`,
  `@keyframes ow-k-blink{0%,49%{opacity:1}50%,100%{opacity:.25}}`,
  `.ow-on .ow-led{animation:ow-k-blink .5s steps(1) infinite}`,
  `.ow-on .ow-led2{animation:ow-k-blink .8s steps(1) .2s infinite}`,
  // ticker
  `@keyframes ow-k-tick{from{transform:translateX(0)}to{transform:translateX(-560px)}}`,
  `.ow-on .ow-tick{animation:ow-k-tick 16s linear infinite}`,
].join("\n");

// ── drawing helpers ─────────────────────────────────────────────────────────
const INK = "#121212";
const YEL = "#ffd84a";
const PINK = "#ff7ab6";
const LIME = "#b6f36a";
const CREAM = "#fff6df";

/** Pixel heart (7×6 grid, 2 units per pixel) centred on 0,0 */
const HEART = (() => {
  const pts = [
    [1, 0], [3, 0], [3, 1], [4, 1], [4, 0], [6, 0], [6, 1], [7, 1], [7, 3], [6, 3], [6, 4], [5, 4], [5, 5],
    [4, 5], [4, 6], [3, 6], [3, 5], [2, 5], [2, 4], [1, 4], [1, 3], [0, 3], [0, 1], [1, 1],
  ];
  return "M" + pts.map(([x, y]) => `${x * 2 - 7} ${y * 2 - 6}`).join("L") + "Z";
})();

const burst = (rx: number, ry: number, n: number, inner = 0.72) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const k = i % 2 ? inner + ((i * 37) % 7) / 60 : 1;
    return `${(Math.cos(a) * rx * k).toFixed(1)},${(Math.sin(a) * ry * k).toFixed(1)}`;
  }).join(" ");

const Envelope: React.FC<{ fill?: string; mark?: "stamp" | "check" }> = ({ fill = "#fff", mark = "stamp" }) => (
  <g>
    <rect x={-9} y={-6.5} width={18} height={13} fill={INK} transform="translate(1.5 1.5)" />
    <rect x={-9} y={-6.5} width={18} height={13} fill={fill} stroke={INK} strokeWidth={1.6} />
    <path d="M-9 -6.5 L0 1 L9 -6.5" fill="none" stroke={INK} strokeWidth={1.3} />
    {mark === "stamp" ? (
      <path d={HEART} fill={PINK} stroke={INK} strokeWidth={0.8} transform="translate(4.6 2.6) scale(.32)" />
    ) : (
      <path d="M-3.5 2.5 L-1 5 L4 -0.5" fill="none" stroke={INK} strokeWidth={1.8} transform="translate(0 -0.5)" />
    )}
  </g>
);

/** Win98 3D bevel around a rect (light top-left, dark bottom-right) */
const Bevel: React.FC<{ x: number; y: number; w: number; h: number; inset?: boolean }> = ({ x, y, w, h, inset }) => {
  const a = inset ? "#808080" : "#ffffff";
  const b = inset ? "#ffffff" : "#808080";
  return (
    <g fill="none" strokeWidth={1}>
      <path d={`M${x + 0.5} ${y + h - 0.5}V${y + 0.5}H${x + w - 0.5}`} stroke={a} />
      <path d={`M${x + w - 0.5} ${y + 0.5}V${y + h - 0.5}H${x + 0.5}`} stroke={b} />
    </g>
  );
};

const TICKER = "BREAK THE NETWORK ✦ WATCH IT ROLL BACK ✦ THE SERVER IS ALWAYS RIGHT ✦ INSTANT ON SLOW CONNECTIONS ✦ ";

export const OptiwireArt: React.FC<ArtProps> = ({ active }) => {
  const stillPkt = at(LEN * 0.47);
  return (
    <svg
      viewBox="0 0 400 200"
      preserveAspectRatio="xMidYMid slice"
      className={`ow-root absolute inset-0 w-full h-full ${active ? "ow-on" : ""}`}
      role="img"
      aria-label="Optiwire comic: a like button jumps from 41 to 42 instantly while the request crawls down a slow copper wire to the server; when lightning breaks the network the like rolls back, otherwise the server agrees"
    >
      <style>{CSS}</style>
      <defs>
        <pattern id="ow-dots" width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill={CREAM} />
          <circle cx="4" cy="4" r=".8" fill="#e7cf9a" />
        </pattern>
      </defs>
      <rect width="400" height="200" fill="url(#ow-dots)" />

      {/* ── header: logo, attribute chip, live demo sticker ── */}
      <g>
        <text x={27} y={29} fontSize={21} fill={INK} textLength={47} lengthAdjust="spacingAndGlyphs">Opti</text>
        <rect x={80} y={10} width={56} height={25} rx={5} fill={INK} transform="translate(3 3)" />
        <rect x={80} y={10} width={56} height={25} rx={5} fill={PINK} stroke={INK} strokeWidth={2.5} />
        <text x={85} y={29} fontSize={21} fill={INK} textLength={46} lengthAdjust="spacingAndGlyphs">wire</text>
      </g>
      <g transform="translate(152 13)">
        <rect width={84} height={16} rx={3} fill={INK} transform="translate(2 2)" />
        <rect width={84} height={16} rx={3} fill="#fff" stroke={INK} strokeWidth={1.6} />
        <text className="ow-mono" x={42} y={11.5} fontSize={9} textAnchor="middle" fill={INK}>
          #[<tspan fill="#d6337f">Optimistic</tspan>]
        </text>
      </g>
      <g transform="translate(336 20) rotate(7)">
        <rect x={-34} y={-9} width={68} height={18} rx={9} fill={INK} transform="translate(2 2)" />
        <rect x={-34} y={-9} width={68} height={18} rx={9} fill={LIME} stroke={INK} strokeWidth={2} />
        <text x={0} y={3.6} fontSize={9.5} textAnchor="middle" fill={INK}>LIVE DEMO!</text>
      </g>

      {/* ── the copper delay line ── */}
      <path d={WIRE_D} fill="none" stroke={INK} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />
      <path d={WIRE_D} fill="none" stroke="#d9822b" strokeWidth={4.4} strokeLinejoin="round" strokeLinecap="round" />
      <path d={WIRE_D} fill="none" stroke="#ffc178" strokeWidth={1.3} strokeLinejoin="round" strokeDasharray="5 7" />
      {/* break in the wire after the zap */}
      <g className="ow-anim ow-a ow-break">
        <rect x={ZAP_AT[0] - 6} y={ZAP_AT[1] - 7} width={12} height={14} fill={CREAM} />
        <path
          d={`M${ZAP_AT[0] - 3} ${ZAP_AT[1] - 7}l3 3l-3 2M${ZAP_AT[0] + 3} ${ZAP_AT[1] + 7}l-3 -3l3 -2`}
          stroke="#d9822b" strokeWidth={2} fill="none"
        />
      </g>
      {/* wire tag */}
      <g transform="translate(211 160) rotate(-3)">
        <rect x={-38} y={0} width={76} height={13} fill={INK} transform="translate(2 2)" />
        <rect x={-38} y={0} width={76} height={13} fill={YEL} stroke={INK} strokeWidth={1.5} />
        <text className="ow-mono" x={0} y={9.4} fontSize={7.5} textAnchor="middle" fill={INK}>SLOW 3G · 2400ms</text>
      </g>

      {/* ── client card ── */}
      <g className="ow-a ow-jitter">
        <rect x={26} y={40} width={124} height={126} fill={INK} transform="translate(4 4)" />
        <rect x={26} y={40} width={124} height={126} fill="#fffdf6" stroke={INK} strokeWidth={2.5} />
        <rect x={27.25} y={41.25} width={121.5} height={14} fill={YEL} />
        <path d="M27 55.5H149" stroke={INK} strokeWidth={2} />
        <text className="ow-mono" x={33} y={51.5} fontSize={7.5} fill={INK}>post.blade.php</text>
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${112 + i * 11} 44)`}>
            <rect width={9} height={8} fill="#c0c0c0" stroke={INK} strokeWidth={0.8} />
            <Bevel x={0.4} y={0.4} w={8.2} h={7.2} />
            {i === 0 && <path d="M2 6h4" stroke={INK} strokeWidth={1.2} />}
            {i === 1 && <rect x={2} y={1.8} width={5} height={4.2} fill="none" stroke={INK} strokeWidth={0.9} />}
            {i === 2 && <path d="M2.3 2l4.4 4.2M6.7 2L2.3 6.2" stroke={INK} strokeWidth={1.1} />}
          </g>
        ))}
        {/* post */}
        <rect x={35} y={63} width={16} height={16} fill={PINK} stroke={INK} strokeWidth={1.6} />
        <path d="M39 69h2v2h-2zM45 69h2v2h-2zM39 74h8v1.6h-8z" fill={INK} />
        <rect x={56} y={64} width={38} height={5} fill={INK} />
        <rect x={56} y={73} width={24} height={4} fill="#b9ae96" />
        <rect x={35} y={86} width={104} height={4} fill="#d8ceb8" />
        <rect x={35} y={94} width={92} height={4} fill="#d8ceb8" />
        <rect x={35} y={102} width={70} height={4} fill="#d8ceb8" />

        {/* like button: wire:click="toggleLike" */}
        <g className="ow-fb ow-a ow-btn">
          <rect x={35} y={119} width={62} height={23} rx={11.5} fill={INK} transform="translate(2.5 2.5)" />
          <rect className="ow-a ow-unliked" style={{ opacity: 0 }} x={35} y={119} width={62} height={23} rx={11.5} fill="#fff" stroke={INK} strokeWidth={2} />
          <rect className="ow-a ow-liked" x={35} y={119} width={62} height={23} rx={11.5} fill={PINK} stroke={INK} strokeWidth={2} />
          <path className="ow-a ow-unliked" style={{ opacity: 0 }} d={HEART} transform="translate(50 130.5) scale(.82)" fill="#fff" stroke={INK} strokeWidth={1.8} />
          <path className="ow-a ow-liked" d={HEART} transform="translate(50 130.5) scale(.82)" fill="#e8174f" stroke={INK} strokeWidth={1.8} />
          <path className="ow-a ow-liked" d="M45.5 127h1.7v1.7h-1.7z" fill="#fff" />
          <svg x={60} y={121} width={32} height={19} overflow="hidden">
            <text className="ow-a ow-n41" style={{ opacity: 0 }} x={2} y={14.5} fontSize={13} fill={INK}>41</text>
            <text className="ow-a ow-n42" x={2} y={14.5} fontSize={13} fill={INK}>42</text>
          </svg>
        </g>
        {/* comment button for flavour */}
        <rect x={104} y={121.5} width={36} height={18} rx={9} fill="#fff" stroke={INK} strokeWidth={1.6} />
        <path d="M111 126h11v6h-6l-3 3v-3h-2z" fill="none" stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />
        <text x={125} y={134.5} fontSize={8.5} fill={INK}>3</text>

        {/* pending state while a request is in flight */}
        <g className="ow-a ow-sync">
          <circle cx={39} cy={153} r={3} fill="none" stroke={INK} strokeWidth={1.4} strokeDasharray="3 2" />
          <text className="ow-mono" x={45} y={156} fontSize={7.5} fill="#7a6f58">syncing…</text>
        </g>

        {/* VHS scanline sweep during rollback */}
        <rect className="ow-anim ow-a ow-scan" x={27.5} y={42} width={121} height={6} fill="#6fe3ff" />
      </g>

      {/* click ring + Win98 cursor */}
      <circle className="ow-fb ow-anim ow-a ow-ring" cx={50} cy={130.5} r={14} fill="none" stroke={INK} strokeWidth={2} />
      <g transform="translate(55 133)">
        <path
          className="ow-a ow-cursor"
          d="M0 0V16L4 12L7 18L9.6 16.8L6.6 11H11.5Z"
          fill="#fff" stroke={INK} strokeWidth={1.2} strokeLinejoin="miter"
        />
      </g>

      {/* INSTANT! burst */}
      <g transform="translate(136 101)">
        <g className="ow-fb ow-a ow-instant" style={{ transform: "rotate(-8deg)" }}>
          <polygon points={burst(35, 22, 11)} fill={INK} transform="translate(3 3)" />
          <polygon points={burst(35, 22, 11)} fill={YEL} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <text x={0} y={1} fontSize={9.5} textAnchor="middle" fill={INK} textLength={50} lengthAdjust="spacingAndGlyphs">INSTANT!</text>
          <text className="ow-mono" x={0} y={10} fontSize={7.5} textAnchor="middle" fill="#d6337f">0 ms</text>
        </g>
      </g>

      {/* ── server ── */}
      <g>
        <rect x={291} y={46} width={84} height={120} fill={INK} transform="translate(4 4)" />
        <rect x={291} y={46} width={84} height={120} fill="#c9c1b2" stroke={INK} strokeWidth={2.5} />
        <Bevel x={292.5} y={47.5} w={81} h={117} />
        {/* LCD */}
        <rect x={299} y={54} width={68} height={22} fill="#142414" stroke={INK} strokeWidth={1.2} />
        <Bevel x={298.5} y={53.5} w={69} h={23} inset />
        <g className="ow-a ow-lcd-wait">
          <text className="ow-mono" x={303} y={64} fontSize={7.5} fill="#7dff8a">POST /like</text>
          <text className="ow-mono" x={303} y={73} fontSize={7.5} fill="#7dff8a">waiting…</text>
        </g>
        <g className="ow-anim ow-a ow-lcd-ok">
          <text className="ow-mono" x={303} y={64} fontSize={7.5} fill="#7dff8a">likes = 42</text>
          <text className="ow-mono" x={303} y={73} fontSize={7.5} fill="#e9ff7d">200 OK ✓</text>
        </g>
        <g className="ow-anim ow-a ow-lcd-ok41">
          <text className="ow-mono" x={303} y={64} fontSize={7.5} fill="#7dff8a">likes = 41</text>
          <text className="ow-mono" x={303} y={73} fontSize={7.5} fill="#e9ff7d">200 OK ✓</text>
        </g>
        {/* drive bays */}
        {[84, 98].map((y) => (
          <g key={y}>
            <rect x={299} y={y} width={68} height={10} fill="#bdb4a3" stroke={INK} strokeWidth={1} />
            <Bevel x={299.5} y={y + 0.5} w={67} h={9} />
            <rect x={305} y={y + 4} width={30} height={2} fill="#6d6455" />
          </g>
        ))}
        {/* LEDs */}
        <rect className="ow-led" x={351} y={87} width={5} height={4} fill="#58f05a" stroke={INK} strokeWidth={0.8} />
        <rect className="ow-led2" x={359} y={87} width={5} height={4} fill="#ffb02e" stroke={INK} strokeWidth={0.8} />
        <rect className="ow-led2" x={351} y={101} width={5} height={4} fill="#58f05a" stroke={INK} strokeWidth={0.8} />
        {/* vents */}
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={303} y={118 + i * 5} width={34} height={2} fill="#8e8574" />
        ))}
        {/* nameplate */}
        <rect x={342} y={118} width={26} height={11} fill="#f4433a" stroke={INK} strokeWidth={1} />
        <text x={355} y={126.3} fontSize={6.2} textAnchor="middle" fill="#fff">PHP</text>
        <circle cx={355} cy={147} r={6} fill="#d8d0c0" stroke={INK} strokeWidth={1.2} />
        <path d="M355 143v3.5" stroke={INK} strokeWidth={1.2} />
        {/* port */}
        <rect x={287} y={126} width={7} height={10} fill="#8e8574" stroke={INK} strokeWidth={1.4} />
      </g>

      {/* server says: */}
      <g transform="translate(330 33)">
        <g className="ow-fb ow-anim ow-a ow-agree">
          <path d="M-52 -12H40V10H4L-6 20L-6 10H-52Z" fill={INK} transform="translate(2.5 2.5)" />
          <path d="M-52 -12H40V10H4L-6 20L-6 10H-52Z" fill={LIME} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <text x={-6} y={3.2} fontSize={9} textAnchor="middle" fill={INK} textLength={84} lengthAdjust="spacingAndGlyphs">SERVER AGREES ✓</text>
        </g>
      </g>

      {/* ── envelopes ── */}
      <g className="ow-still" transform={`translate(${stillPkt[0]} ${stillPkt[1]})`}>
        {/* motion ghosts trailing below (it's climbing the wire) */}
        <rect x={-8} y={9} width={16} height={7} fill="#fff" stroke={INK} strokeWidth={1} opacity={0.45} />
        <rect x={-7} y={18} width={14} height={5} fill="#fff" stroke={INK} strokeWidth={1} opacity={0.22} />
        <Envelope />
      </g>
      <g className="ow-anim ow-a ow-pkt1"><Envelope /></g>
      <g className="ow-anim ow-a ow-pkt2"><Envelope /></g>
      <g className="ow-anim ow-a ow-ret2"><Envelope fill={LIME} mark="check" /></g>
      <g className="ow-anim ow-a ow-pkt3"><Envelope /></g>

      {/* ── the zap ── */}
      {[[-14, -10], [12, -12], [-10, 12], [14, 8], [0, -16]].map(([dx, dy], i) => (
        <rect
          key={i}
          className="ow-fb ow-anim ow-a ow-shard"
          x={ZAP_AT[0] - 2.5} y={ZAP_AT[1] - 2.5} width={5} height={5}
          fill={i % 2 ? "#fff" : PINK} stroke={INK} strokeWidth={1}
          style={{ ["--dx" as string]: `${dx}px`, ["--dy" as string]: `${dy}px` } as React.CSSProperties}
        />
      ))}
      <path
        className="ow-anim ow-a ow-bolt"
        d={`M${ZAP_AT[0] + 22} 30L${ZAP_AT[0] + 6} ${ZAP_AT[1] - 30}L${ZAP_AT[0] + 14} ${ZAP_AT[1] - 28}L${ZAP_AT[0] - 1} ${ZAP_AT[1] - 2}L${ZAP_AT[0] + 2} ${ZAP_AT[1] - 22}L${ZAP_AT[0] - 6} ${ZAP_AT[1] - 24}L${ZAP_AT[0] + 8} 30Z`}
        fill={YEL} stroke={INK} strokeWidth={2} strokeLinejoin="round"
      />
      <g transform={`translate(${ZAP_AT[0] + 6} ${ZAP_AT[1] + 36})`}>
        <g className="ow-fb ow-anim ow-a ow-zap">
          <polygon points={burst(36, 23, 9, 0.66)} fill={INK} transform="translate(3 3)" />
          <polygon points={burst(36, 23, 9, 0.66)} fill={PINK} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <text x={0} y={2} fontSize={12} textAnchor="middle" fill="#fff" stroke={INK} strokeWidth={2.4} paintOrder="stroke">ZAP!</text>
          <text className="ow-mono" x={0} y={11} fontSize={6.5} textAnchor="middle" fill={INK} textLength={44} lengthAdjust="spacingAndGlyphs">network broke</text>
        </g>
      </g>

      {/* ── rollback ── */}
      <g transform="translate(88 86)">
        <g className="ow-fb ow-anim ow-a ow-rewind">
          <rect x={-56} y={-13} width={112} height={26} fill={INK} transform="translate(3 3)" />
          <rect x={-56} y={-13} width={112} height={26} fill={PINK} stroke={INK} strokeWidth={2.5} />
          <path d="M-47 0l9 -6v12zM-38 0l9 -6v12z" fill={INK} />
          <text x={12} y={4.8} fontSize={13} textAnchor="middle" fill="#fff" stroke={INK} strokeWidth={2.6} paintOrder="stroke">ROLLBACK</text>
        </g>
      </g>
      {/* Win98 error dialog (wire:optimistic.show.failed) */}
      <g transform="translate(102 161)">
        <g className="ow-fb ow-anim ow-a ow-err">
          <rect x={-46} y={-14} width={92} height={30} fill={INK} transform="translate(3 3)" />
          <rect x={-46} y={-14} width={92} height={30} fill="#c0c0c0" stroke={INK} strokeWidth={1.4} />
          <Bevel x={-45.3} y={-13.3} w={90.6} h={28.6} />
          <rect x={-43.5} y={-11.5} width={87} height={9} fill="#0a246a" />
          <text className="ow-mono" x={-41} y={-4.6} fontSize={6.5} fill="#fff">Error</text>
          <rect x={35} y={-10.5} width={7} height={7} fill="#c0c0c0" />
          <path d="M36.5 -9l4 4M40.5 -9l-4 4" stroke={INK} strokeWidth={1} />
          <circle cx={-35} cy={6} r={5.5} fill="#e0201b" stroke={INK} strokeWidth={0.9} />
          <path d="M-37.2 3.8l4.4 4.4M-32.8 3.8l-4.4 4.4" stroke="#fff" strokeWidth={1.4} />
          <text className="ow-mono" x={-26} y={4.5} fontSize={6.5} fill={INK}>Like failed.</text>
          <text className="ow-mono" x={-26} y={12} fontSize={6.5} fill={INK}>Rolled back.</text>
        </g>
      </g>
      {/* confirmed badge after the server agrees */}
      <g transform="translate(66 112)">
        <g className="ow-fb ow-anim ow-a ow-confirmed">
          <rect x={-34} y={-8} width={68} height={15} rx={7.5} fill={INK} transform="translate(2 2)" />
          <rect x={-34} y={-8} width={68} height={15} rx={7.5} fill={LIME} stroke={INK} strokeWidth={1.8} />
          <text x={0} y={2.8} fontSize={7.5} textAnchor="middle" fill={INK} textLength={56} lengthAdjust="spacingAndGlyphs">CONFIRMED ✓</text>
        </g>
      </g>

      {/* ── ticker ── */}
      <g transform="translate(200 187) rotate(-1.6)">
        <rect x={-230} y={-9} width={460} height={18} fill={PINK} transform="translate(0 3)" />
        <rect x={-230} y={-9} width={460} height={18} fill={INK} />
        <g className="ow-tick">
          {[0, 1].map((i) => (
            <text key={i} x={-230 + i * 560} y={3.4} fontSize={8.5} fill={YEL} textLength={556} lengthAdjust="spacingAndGlyphs">
              {TICKER}
            </text>
          ))}
        </g>
      </g>
    </svg>
  );
};
