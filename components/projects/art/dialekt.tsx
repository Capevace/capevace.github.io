// Dialekt: a locale matrix (translation keys × locales) inside a dark
// dialekt.fabrik.computer-style terminal. Missing keys glow red; while active,
// `npx dialekt translate` runs and fills each gap cell by cell: the word pops
// up in a speech bubble, types itself out, then settles green into the file.
// Everything is a pure function of a tick counter `t`, advanced by an interval
// only while `active`; inactive, the art rests on a mid-run still frame.
import React, { useEffect, useState } from "react";
import type { ArtProps } from "./kit";
import "./dialekt.css";

const KEYS = ["login", "logout", "password", "register", "welcome"] as const;
const LOCALES = ["en", "de", "fr", "ja"] as const;
type Loc = (typeof LOCALES)[number];

const T: Record<(typeof KEYS)[number], Record<Loc, string>> = {
  login: { en: "Log in", de: "Anmelden", fr: "Connexion", ja: "ログイン" },
  logout: { en: "Log out", de: "Abmelden", fr: "Déconnexion", ja: "ログアウト" },
  password: { en: "Password", de: "Passwort", fr: "Mot de passe", ja: "パスワード" },
  register: { en: "Register", de: "Registrieren", fr: "S’inscrire", ja: "新規登録" },
  welcome: { en: "Welcome", de: "Willkommen", fr: "Bienvenue", ja: "ようこそ" },
};

// The gaps, in the order dialekt fills them: [row, locale]
const MISSING: [number, Loc][] = [
  [0, "ja"],
  [1, "fr"],
  [1, "ja"],
  [2, "de"],
  [3, "de"],
  [3, "fr"],
  [4, "ja"],
];

const CMD = "npx dialekt translate";
const TICK = 85; // ms
const F0 = 30; // first fill tick
const CELL = 12; // ticks per filled cell
const DONE = F0 + MISSING.length * CELL;
const LOOP = DONE + 34;
const REST = F0 + 3 * CELL + 8; // still frame: 3 filled, 4th word fully in its bubble
const SPIN = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏";

const G = "#4ade80"; // dialekt green
const RED = "#f87171";
const FONT = 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "Hiragino Sans", monospace';

const isWide = (ch: string) => ch.charCodeAt(0) > 0x2e80;
const textW = (s: string, fs: number) => [...s].reduce((w, ch) => w + (isWide(ch) ? fs : fs * 0.6), 0);
/** first chars typed after `steps`; CJK types one glyph per step, latin two */
const typed = (s: string, steps: number) => {
  const chars = [...s];
  const n = isWide(chars[0]) ? steps : steps * 2;
  return chars.slice(0, Math.max(0, n)).join("");
};

interface Layout {
  W: number;
  H: number;
  locs: Loc[];
  x0: number;
  keyW: number;
  colW: number;
  barH: number;
  headY: number;
  headH: number;
  rowH: number;
  fs: number;
  termY: number;
  lines: number;
  path: boolean;
}

const WIDE: Layout = {
  W: 384, H: 192, locs: [...LOCALES], x0: 8, keyW: 72, colW: 74, barH: 16,
  headY: 19, headH: 16, rowH: 21, fs: 8.5, termY: 146, lines: 3, path: true,
};
const COMPACT: Layout = {
  W: 288, H: 162, locs: ["de", "fr", "ja"], x0: 5, keyW: 70, colW: 71, barH: 15,
  headY: 17, headH: 15, rowH: 19, fs: 8, termY: 130, lines: 2, path: false,
};

/** Derive the run state from the tick counter */
function sceneAt(t: number) {
  const filled = new Set<string>();
  let current = -1;
  let u = 0;
  MISSING.forEach(([r, l], k) => {
    const s = F0 + k * CELL;
    if (t >= s + 9) filled.add(`${r}:${l}`);
    else if (t >= s && current < 0) {
      current = k;
      u = t - s;
    }
  });
  return { filled, current, u, done: t >= DONE };
}

export const DialektArt: React.FC<ArtProps> = ({ active, aspect }) => {
  const [t, setT] = useState(REST);

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setT((v) => (v + 1) % LOOP), TICK);
    return () => window.clearInterval(id);
  }, [active]);

  const L = aspect >= 1.9 ? WIDE : COMPACT;
  const { W, H, locs, x0, keyW, colW, fs } = L;
  const { filled, current, u, done } = sceneAt(t);
  const rowsY = L.headY + L.headH;
  const gridW = keyW + locs.length * colW;
  const colX = (l: Loc) => x0 + keyW + locs.indexOf(l) * colW;
  const rowY = (r: number) => rowsY + r * L.rowH;
  const nFilled = filled.size;
  const cur = current >= 0 ? MISSING[current] : null;
  const curVisible = !!cur && locs.includes(cur[1]);
  const missIdx = (r: number, l: Loc) => MISSING.findIndex(([mr, ml]) => mr === r && ml === l);
  const isMissing = (r: number, l: Loc) => missIdx(r, l) >= 0 && !filled.has(`${r}:${l}`);

  // ---- terminal lines ----
  const cmd = CMD.slice(0, Math.min(CMD.length, t));
  const caret = t < CMD.length + 2 && (t >> 2) % 2 === 0;
  const booted = t >= CMD.length + 3;
  const bar = 10;
  const barOn = Math.round((nFilled / MISSING.length) * bar);
  const status = t < F0 ? `${SPIN[t % 10]} diffing lang/en → de, fr, ja …` : cur ? `${SPIN[t % 10]} auth.${KEYS[cur[0]]} → ${cur[1]}` : "";

  const termLines: React.ReactNode[] = [
    <>
      <tspan fill={G}>➜ </tspan>
      <tspan fill="#67e8f9">~/my-app </tspan>
      <tspan fill="#f4f4f5">{cmd}</tspan>
      {caret && <tspan fill={G}>▌</tspan>}
    </>,
  ];
  if (L.lines === 3)
    termLines.push(
      booted ? (
        <>
          <tspan fill={G}>✓ </tspan>
          <tspan fill="#f4f4f5" fontWeight={700}>
            laravel
          </tspan>
          <tspan fill="#a1a1aa"> — 3 target locales </tspan>
          <tspan fill="#71717a">(de, fr, ja)</tspan>
          <tspan fill={RED}> · 7 missing</tspan>
        </>
      ) : null,
    );
  termLines.push(
    !booted ? null : done ? (
      <>
        <tspan fill={G}>✓ wrote 7 keys </tspan>
        <tspan fill="#71717a">→ lang/{"{de,fr,ja}"}/auth.php</tspan>
      </>
    ) : (
      <tspan fill="#fbbf24">{status}</tspan>
    ),
  );
  const barX = W - x0 - (bar + 4) * fs * 0.6;

  // ---- speech bubble for the cell being translated ----
  let bubble: React.ReactNode = null;
  if (cur && curVisible && u >= 2 && u < 9) {
    const [r, l] = cur;
    const word = T[KEYS[r]][l];
    const shown = typed(word, u - 2);
    const bfs = fs + 0.5;
    const src = T[KEYS[r]].en;
    const pre = `${src} ⇢ `;
    const bw = textW(pre + word, bfs) + 14;
    const bh = bfs + 7;
    const cx = colX(l) + 5 + Math.min(textW(word, fs), colW - 12) / 2;
    const bx = Math.max(3, Math.min(W - 3 - bw, cx - bw / 2));
    const below = r === 0;
    const by = below ? rowY(r) + L.rowH + 2 : rowY(r) - bh - 3;
    const tipX = Math.max(bx + 4, Math.min(bx + bw - 9, cx - 2));
    const tail = below
      ? `${tipX},${by} ${tipX + 5},${by} ${tipX + 1},${by - 4}`
      : `${tipX},${by + bh} ${tipX + 5},${by + bh} ${tipX + 1},${by + bh + 4}`;
    bubble = (
      <g key={current} className="dk-pop" style={{ transformOrigin: `${tipX}px ${below ? by : by + bh}px` }}>
        <rect x={bx + 2} y={by + 2} width={bw} height={bh} fill="#000" opacity={0.6} />
        <polygon points={tail} fill={G} />
        <rect x={bx} y={by} width={bw} height={bh} rx={2} fill={G} />
        <text x={bx + 6} y={by + bh / 2 + bfs * 0.36} fontSize={bfs} fontWeight={700} fill="#052e16">
          <tspan fill="#14532d" fontWeight={400}>
            {pre}
          </tspan>
          {shown}
          {shown.length < word.length && <tspan opacity={0.55}>▌</tspan>}
        </text>
      </g>
    );
  }

  return (
    <div
      className={`dk-root${active ? " dk-on" : ""}`}
      role="img"
      aria-label="Dialekt filling missing translation keys across en, de, fr and ja locale files from the terminal"
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid slice"
        fontFamily={FONT}
        aria-hidden
      >
        <defs>
          <pattern id={`dk-scan-${W}`} width="4" height="2" patternUnits="userSpaceOnUse">
            <rect width="4" height="1" fill="#fff" opacity="0.025" />
          </pattern>
          <radialGradient id={`dk-glow-${W}`} cx="0.5" cy="0.4" r="0.8">
            <stop offset="0" stopColor="#13241a" />
            <stop offset="0.55" stopColor="#0c0d0f" />
            <stop offset="1" stopColor="#060607" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill={`url(#dk-glow-${W})`} />

        {/* ---- chrome: dots, wordmark, file, adapter ---- */}
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={x0 + 3 + i * 8} cy={L.barH / 2} r={2.4} fill="#3f3f46" />
        ))}
        <text x={x0 + 26} y={L.barH / 2 + 3.4} fontSize={fs + 1.5} fontWeight={800} fill="#f4f4f5" letterSpacing={-0.2}>
          dialekt<tspan fill={G}>.</tspan>
        </text>
        {L.path && (
          <text x={x0 + 84} y={L.barH / 2 + 2.8} fontSize={fs - 1.5} fill="#71717a">
            lang/{"{"}
            <tspan fill="#a1a1aa">en,de,fr,ja</tspan>
            {"}"}/auth.php
          </text>
        )}
        <rect x={W - x0 - 40.5} y={L.barH / 2 - 5.5} width={40} height={11} rx={1.5} fill="none" stroke="#3f3f46" />
        <text x={W - x0 - 20.5} y={L.barH / 2 + 2.6} fontSize={fs - 1.5} fill="#a1a1aa" textAnchor="middle">
          laravel
        </text>
        <line x1={0} x2={W} y1={L.barH + 0.5} y2={L.barH + 0.5} stroke="#27272a" />

        {/* ---- matrix header: key + locales with coverage bars ---- */}
        <g fontSize={fs - 0.5}>
          <text x={x0 + 3} y={L.headY + 8} fill="#52525b">
            key
          </text>
          {locs.map((l) => {
            const x = colX(l);
            const total = KEYS.length;
            const have = l === "en" ? total : KEYS.filter((_, r) => !isMissing(r, l)).length;
            const full = have === total;
            const bw = colW - 42;
            return (
              <g key={l}>
                <text x={x + 5} y={L.headY + 8} fill={l === "en" ? "#f4f4f5" : full ? G : "#e4e4e7"} fontWeight={700}>
                  {l}
                </text>
                {l === "en" ? (
                  <text x={x + 20} y={L.headY + 8} fill="#52525b" fontSize={fs - 2}>
                    source
                  </text>
                ) : (
                  <>
                    <rect x={x + 20} y={L.headY + 3.5} width={bw} height={4} fill="#27272a" />
                    <rect
                      className="dk-bar"
                      x={x + 20}
                      y={L.headY + 3.5}
                      width={bw}
                      height={4}
                      fill={full ? G : "#f59e0b"}
                      style={{ transform: `scaleX(${have / total})`, transformOrigin: `${x + 20}px 0` }}
                    />
                    <text x={x + colW - 5} y={L.headY + 8} fill={full ? G : "#71717a"} fontSize={fs - 2} textAnchor="end">
                      {have}/{total}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </g>

        {/* ---- grid ---- */}
        <g shapeRendering="crispEdges">
          <rect x={x0} y={rowsY} width={gridW} height={KEYS.length * L.rowH} fill="#09090a" opacity={0.8} />
          {Array.from({ length: KEYS.length + 1 }, (_, r) => (
            <line key={r} x1={x0} x2={x0 + gridW} y1={rowY(r) + 0.5} y2={rowY(r) + 0.5} stroke="#27272a" />
          ))}
          {locs.map((l) => (
            <line key={l} x1={colX(l) + 0.5} x2={colX(l) + 0.5} y1={rowsY} y2={rowY(KEYS.length)} stroke="#1c1c20" />
          ))}
        </g>

        <g fontSize={fs}>
          {KEYS.map((k, r) => {
            const y = rowY(r) + L.rowH / 2 + fs * 0.36;
            return (
              <g key={k}>
                <text x={x0 + 3} y={y} fill="#a1a1aa">
                  <tspan fill="#52525b">'</tspan>
                  {k}
                  <tspan fill="#52525b">'</tspan>
                  {L.path && <tspan fill="#3f3f46"> =&gt;</tspan>}
                </text>
                {locs.map((l) => {
                  const x = colX(l);
                  const isCur = !!cur && cur[0] === r && cur[1] === l;
                  if (isMissing(r, l)) {
                    const mw = textW("missing", fs - 1.5) + 6;
                    return (
                      <g key={l} className={isCur ? undefined : "dk-miss"}>
                        <rect
                          x={x + 4.5}
                          y={rowY(r) + L.rowH / 2 - 5.5}
                          width={mw}
                          height={11}
                          fill="#f8717114"
                          stroke={RED}
                          strokeDasharray="2 1.5"
                        />
                        <text x={x + 7.5} y={rowY(r) + L.rowH / 2 + 2.6} fontSize={fs - 1.5} fill={RED}>
                          missing
                        </text>
                      </g>
                    );
                  }
                  const k2 = missIdx(r, l);
                  const isNew = k2 >= 0;
                  const fresh = isNew && t - (F0 + k2 * CELL) < 13;
                  return (
                    <g key={l}>
                      {isNew && (
                        <rect x={x + 1} y={rowY(r) + 1} width={colW - 1} height={L.rowH - 1} fill={G} opacity={fresh ? 0.22 : 0.07} />
                      )}
                      <text x={x + 5} y={y} fill={l === "en" ? "#e4e4e7" : isNew ? G : "#a1a1aa"}>
                        {T[k][l]}
                      </text>
                      {isNew && textW(T[k][l], fs) + 15 < colW && (
                        <text x={x + colW - 4} y={y} fill={G} fontSize={fs - 1} textAnchor="end" opacity={0.85}>
                          ✓
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>

        {/* selection cursor gliding to the cell being translated */}
        {cur && curVisible && (
          <g className="dk-sel" style={{ transform: `translate(${colX(cur[1])}px, ${rowY(cur[0])}px)` }}>
            <rect x={-0.5} y={-0.5} width={colW + 1} height={L.rowH + 1} fill="none" stroke={G} strokeWidth={3} opacity={0.25} />
            <rect x={0.5} y={0.5} width={colW - 1} height={L.rowH - 1} fill="none" stroke={G} />
          </g>
        )}

        {done && <rect x={x0 + 0.5} y={rowsY + 0.5} width={gridW - 1} height={KEYS.length * L.rowH} fill="none" stroke={G} opacity={0.6} />}

        {bubble}

        {/* ---- terminal ---- */}
        <line x1={0} x2={W} y1={L.termY - 4.5} y2={L.termY - 4.5} stroke="#27272a" />
        <rect x={0} y={L.termY - 4} width={W} height={H - L.termY + 4} fill="#000" opacity={0.35} />
        {termLines.map((line, i) => (
          <text key={i} x={x0} y={L.termY + 8 + i * (fs + 4.5)} fontSize={fs}>
            {line}
          </text>
        ))}
        {booted && !done && t >= F0 && (
          <text x={barX} y={L.termY + 8 + (termLines.length - 1) * (fs + 4.5)} fontSize={fs} fill="#3f3f46">
            <tspan fill={G}>{"█".repeat(barOn)}</tspan>
            {"█".repeat(bar - barOn)}
            <tspan fill="#a1a1aa"> {nFilled}/7</tspan>
          </text>
        )}

        <rect width={W} height={H} fill={`url(#dk-scan-${W})`} pointerEvents="none" />
      </svg>
    </div>
  );
};
