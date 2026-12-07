// "Arcade" /about variant: Lukas as a playable character in an 80s arcade
// cabinet. Marquee, CRT screen (player select, story mode, command list,
// high scores, bonus stages, continue screen) and a working control panel.
// Every fact comes from ./aboutData or data/projects; game words are décor.
// Motion is one-off only (boot sequence, counters, stage wipes, countdown).
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useInView, useReducedMotion } from "framer-motion";
import type { AboutVariantProps } from "./AboutShell";
import type { LifeEvent } from "./aboutData";
import { LINKS, PERSON, STACK, THEMES, TIMELINE, findProject, useAboutStats } from "./aboutData";
import type { Project } from "../projects/shared";
import "./arcade.css";

// ── Helpers ─────────────────────────────────────────────────────────────────

const pad = (n: number, len = 6) => String(n).padStart(len, "0");
const span = (e: LifeEvent) => (e.to === undefined ? `${e.from}` : `${e.from}–${e.to === "now" ? "NOW" : e.to}`);
const firstSentence = (s?: string | null) => {
  if (!s) return "";
  const m = s.match(/^(.+?[.!?])(\s|$)/);
  return m ? m[1] : s;
};
const urlOf = (p?: Project) => p?.publicUrl || p?.githubUrl || undefined;
const displayName = (name: string) => (name === "Data-Wizard.ai" ? "Data Wizard" : name);

const scrollToId = (id: string) => {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
};

// ── Pixel portrait ──────────────────────────────────────────────────────────
// The real head crop, drawn tiny onto a canvas once per colour, ordered-dithered
// into a 6-colour ramp with a dark sprite outline, then upscaled pixelated.

type Palette = { key: string; button: "A" | "B" | "C" | "D"; label: string; ramp: string[] | null };
const PALETTES: Palette[] = [
  { key: "sunset", button: "A", label: "Sunset", ramp: ["#1e1433", "#6e4555", "#f0486c", "#ffaf7b", "#ffd7a3", "#fffaaa"] },
  { key: "neon", button: "B", label: "Neon", ramp: ["#120a24", "#3a2160", "#7c3aed", "#ff7ae0", "#ffc4f2", "#ffffff"] },
  { key: "dusk", button: "C", label: "Dusk", ramp: ["#170f22", "#3a212d", "#6e4555", "#d98e58", "#f2c98a", "#fcf5e5"] },
  { key: "true", button: "D", label: "True colour", ramp: null },
];
const SPRITE_W = 46;
const SPRITE_H = 48;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

function drawSprite(img: HTMLImageElement, canvas: HTMLCanvasElement, ramp: string[] | null) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  ctx.clearRect(0, 0, SPRITE_W, SPRITE_H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, SPRITE_W, SPRITE_H);
  const px = ctx.getImageData(0, 0, SPRITE_W, SPRITE_H).data;
  const solid = new Uint8Array(SPRITE_W * SPRITE_H);
  let lo = 1,
    hi = 0;
  for (let i = 0; i < solid.length; i++) {
    if (px[i * 4 + 3] > 110) {
      solid[i] = 1;
      const l = (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255;
      lo = Math.min(lo, l);
      hi = Math.max(hi, l);
    }
  }
  const colors = ramp?.map(hex);
  const out = ctx.createImageData(SPRITE_W, SPRITE_H);
  const o = out.data;
  for (let y = 0; y < SPRITE_H; y++) {
    for (let x = 0; x < SPRITE_W; x++) {
      const i = y * SPRITE_W + x;
      if (!solid[i]) continue;
      // Outline wherever the sprite meets transparency (not at the cropped bottom)
      const edge =
        (x > 0 && !solid[i - 1]) ||
        (x < SPRITE_W - 1 && !solid[i + 1]) ||
        (y > 0 && !solid[i - SPRITE_W]) ||
        (y < SPRITE_H - 1 && !solid[i + SPRITE_W]) ||
        x === 0 ||
        x === SPRITE_W - 1 ||
        y === 0;
      const t = (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 - 0.5;
      let rgb: number[];
      if (colors) {
        if (edge) rgb = colors[0];
        else {
          const l = (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255;
          const n = (l - lo) / Math.max(0.01, hi - lo);
          const steps = colors.length - 2;
          const idx = Math.max(1, Math.min(colors.length - 1, Math.round(n * steps + t) + 1));
          rgb = colors[idx];
        }
      } else {
        // True colour: posterise each channel to 5 levels with the same dither
        const q = (v: number) => Math.max(0, Math.min(255, Math.round((v / 255) * 4 + t) * 64));
        rgb = edge ? [30, 20, 51] : [q(px[i * 4]), q(px[i * 4 + 1]), q(px[i * 4 + 2])];
      }
      o[i * 4] = rgb[0];
      o[i * 4 + 1] = rgb[1];
      o[i * 4 + 2] = rgb[2];
      o[i * 4 + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
}

const PixelPortrait: React.FC<{ palette: Palette }> = ({ palette }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      imgRef.current = img;
      setReady(true);
    };
    img.src = PERSON.portrait.head;
    return () => {
      img.onload = null;
    };
  }, []);

  useEffect(() => {
    if (ready && imgRef.current && canvasRef.current) drawSprite(imgRef.current, canvasRef.current, palette.ramp);
  }, [ready, palette]);

  return (
    <canvas ref={canvasRef} width={SPRITE_W} height={SPRITE_H} aria-hidden="true" className={`ar-sprite ${ready ? "is-ready" : ""}`} />
  );
};

// ── Small pieces ────────────────────────────────────────────────────────────

/** Counts up once when `start` flips; renders the real value for SSR/no-JS */
const Counter: React.FC<{ to: number; start: boolean; digits?: number }> = ({ to, start, digits = 0 }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!start || reduce || !ref.current) return;
    const el = ref.current;
    const fmt = (v: number) => (digits ? pad(Math.round(v), digits) : String(Math.round(v)));
    const c = animate(0, to, { duration: 1.4, ease: [0.2, 0.7, 0.3, 1], onUpdate: (v) => (el.textContent = fmt(v)) });
    return () => c.stop();
  }, [start, to, reduce, digits]);
  return <span ref={ref}>{digits ? pad(to, digits) : to}</span>;
};

type Token = "u" | "d" | "f" | "b" | "df" | "db" | "uf" | "ub" | "A" | "B" | "C" | "D";
const ARROW: Record<string, string> = { u: "↑", d: "↓", f: "→", b: "←", df: "↘", db: "↙", uf: "↗", ub: "↖" };
const ARROW_LABEL: Record<string, string> = {
  u: "up",
  d: "down",
  f: "forward",
  b: "back",
  df: "down-forward",
  db: "down-back",
  uf: "up-forward",
  ub: "up-back",
};

const Inputs: React.FC<{ seq: Token[] }> = ({ seq }) => (
  <span className="ar-inputs" role="img" aria-label={`Input: ${seq.map((t) => ARROW_LABEL[t] ?? `button ${t}`).join(", ")}`}>
    {seq.map((t, i) =>
      ARROW[t] ? (
        <span key={i} className="ar-key" aria-hidden="true">
          {ARROW[t]}
        </span>
      ) : (
        <span key={i} className={`ar-btn-glyph ar-btn-${t}`} aria-hidden="true">
          {t}
        </span>
      ),
    )}
  </span>
);

const Heading: React.FC<{ id: string; kicker: string; children: React.ReactNode; note?: React.ReactNode }> = ({
  id,
  kicker,
  children,
  note,
}) => (
  <header className="ar-heading">
    <p className="ar-kicker">{kicker}</p>
    <h2 id={id} className="ar-h2">
      {children}
    </h2>
    {note && <p className="ar-heading-note">{note}</p>}
  </header>
);

const ext = { target: "_blank", rel: "noreferrer" } as const;

// ── Content tables ──────────────────────────────────────────────────────────

const KIND: Record<LifeEvent["kind"], { label: string; cls: string }> = {
  education: { label: "SCHOOL", cls: "k-edu" },
  freelance: { label: "SIDE QUEST", cls: "k-free" },
  work: { label: "JOB", cls: "k-work" },
  milestone: { label: "BOSS", cls: "k-boss" },
  research: { label: "LAB", cls: "k-lab" },
};

/** Where each stage sits on the desktop map (percent of the map box) */
const NODE_POS: [number, number][] = [
  [8, 62],
  [22, 30],
  [36, 58],
  [50, 24],
  [64, 56],
  [78, 22],
  [92, 50],
];

/** Short map labels for the stages (shortened org names from TIMELINE) */
const mapLabel = (e: LifeEvent) => {
  if (e.kind === "freelance") return "Freelancing";
  if (e.kind === "milestone") return "Thesis";
  if (e.kind === "research") return "Mátéffy Research";
  if (e.org?.startsWith("Gymnasium")) return "Johanneum";
  if (e.org?.startsWith("Leuphana")) return "Leuphana";
  if (e.org?.startsWith("AStA")) return "AStA";
  return (e.org ?? e.title).replace(/ GmbH$/, "");
};

const BASIC_ALL: { name: string; seq: Token[] }[] = [
  { name: "PHP", seq: ["A"] },
  { name: "Laravel", seq: ["f", "A"] },
  { name: "TypeScript", seq: ["B"] },
  { name: "React", seq: ["f", "B"] },
  { name: "Livewire", seq: ["d", "A", "B"] },
];
const BASIC = BASIC_ALL.filter((m) => STACK.daily.includes(m.name));

const SPECIALS: { project: string; seq: Token[]; super?: string }[] = [
  { project: "Laravel Introspect", seq: ["d", "df", "f", "d", "df", "f", "A"], super: "SUPER · MOST STARRED" },
  { project: "Data-Wizard.ai", seq: ["b", "db", "d", "df", "f", "C"], super: "SUPER · THESIS" },
  { project: "Struktur", seq: ["d", "df", "f", "C"] },
  { project: "Laraperf", seq: ["f", "d", "df", "A"] },
  { project: "Gesetz", seq: ["b", "f", "D"] },
  { project: "Laravel Job Progress", seq: ["d", "d", "A"] },
  { project: "BetterPiP", seq: ["b", "db", "d", "B"] },
  { project: "beer-robot", seq: ["f", "f", "D"] },
];

const RANKS = ["1ST", "2ND", "3RD", "4TH", "5TH"];

// ── Boot overlay ────────────────────────────────────────────────────────────

const BOOT_LINES = ["MATEFFY SOFTWARE RESEARCH", "ROM CHECK ........ OK", "RAM CHECK ........ OK", "LOADING PLAYER 1 ..."];

const Boot: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  useEffect(() => {
    const t = setTimeout(onDone, 1900);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <motion.div className="ar-boot" initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.35 } }} onClick={onDone} aria-hidden="true">
      <div className="ar-boot-lines">
        {BOOT_LINES.map((l, i) => (
          <motion.p key={l} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 + i * 0.32, duration: 0.01 }}>
            {l}
          </motion.p>
        ))}
      </div>
      <motion.div className="ar-boot-bar" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.2, duration: 1.4, ease: "linear" }} />
    </motion.div>
  );
};

// ── Sections ────────────────────────────────────────────────────────────────

const PlayerSelect: React.FC<{ booted: boolean; credits: number; onExit: () => void }> = ({ booted, credits, onExit }) => {
  const stats = useAboutStats();
  const [palette, setPalette] = useState<Palette>(PALETTES[0]);
  const top = stats.mostStarred[0];
  const immocore = TIMELINE.find((e) => e.org?.startsWith("immocore"));
  const lab = TIMELINE.find((e) => e.kind === "research");

  return (
    <section className="ar-section ar-select" aria-labelledby="ar-select-h">
      {/* HUD */}
      <div className="ar-hud">
        <div className="ar-hud-cell">
          <span className="ar-hud-label ar-c-pink">1UP</span>
          <span className="ar-hud-val" title="Total GitHub stars across all projects">
            <Counter to={stats.stars} start={booted} digits={6} />
          </span>
        </div>
        <div className="ar-hud-cell ar-hud-mid">
          <span className="ar-hud-label ar-c-orange">HI-SCORE</span>
          <span className="ar-hud-val" title={`${top.name}: ${top.stars} GitHub stars`}>
            {pad(top.stars ?? 0)}
          </span>
        </div>
        <div className="ar-hud-cell ar-hud-right">
          <span className="ar-hud-label ar-c-yellow">CREDIT</span>
          <span className="ar-hud-val">{pad(credits, 2)}</span>
        </div>
        <button type="button" onClick={onExit} className="ar-exit">
          <span className="ar-glyph" aria-hidden="true">◂</span> EXIT<span className="ar-hide-sm"> TO HOME</span>
        </button>
      </div>
      <p className="ar-hud-legend">
        1UP = ALL GITHUB STARS · HI-SCORE = {top.name.toUpperCase()}
      </p>

      <Heading id="ar-select-h" kicker="PLAYER SELECT">
        Choose your fighter
      </Heading>

      <div className="ar-select-grid">
        {/* Portrait */}
        <div className="ar-portrait-col">
          <div className="ar-portrait" role="img" aria-label={`Pixel-art portrait of ${PERSON.name}`}>
            <span className="ar-corner tl" aria-hidden="true" />
            <span className="ar-corner tr" aria-hidden="true" />
            <span className="ar-corner bl" aria-hidden="true" />
            <span className="ar-corner br" aria-hidden="true" />
            <span className="ar-1p-tag" aria-hidden="true">
              1P
            </span>
            <div className="ar-portrait-sun" aria-hidden="true" />
            <PixelPortrait palette={palette} />
            <img src={PERSON.portrait.head} alt="" className="ar-portrait-hires" loading="lazy" decoding="async" />
            <span className="ar-portrait-hint" aria-hidden="true">
              HOVER: HI-RES
            </span>
          </div>
          <div className="ar-palette" role="group" aria-label="Costume colour">
            <span className="ar-palette-label">COLOR</span>
            {PALETTES.map((p) => (
              <button
                key={p.key}
                type="button"
                aria-pressed={palette.key === p.key}
                aria-label={`${p.label} colours`}
                title={p.label}
                onClick={() => setPalette(p)}
                className={`ar-btn-glyph ar-btn-${p.button} ar-palette-btn`}
              >
                {p.button}
              </button>
            ))}
          </div>
        </div>

        {/* Profile */}
        <div className="ar-profile">
          <div className="ar-nameplate">
            <span className="ar-nameplate-p" aria-hidden="true">
              P1
            </span>
            <p className="ar-name">
              <span>Lukas</span> <span>Mateffy</span>
            </p>
            <p className="ar-name-sub">
              {PERSON.nameAccented} · {PERSON.tagline}
            </p>
          </div>

          <dl className="ar-profile-list">
            <div>
              <dt>CLASS</dt>
              <dd>{PERSON.title}</dd>
            </div>
            <div>
              <dt>HOME STAGE</dt>
              <dd>
                {PERSON.basedIn}
                <span className="ar-dim"> · {PERSON.places.join(" → ")}</span>
              </dd>
            </div>
            {immocore && (
              <div>
                <dt>MAIN QUEST</dt>
                <dd>
                  {immocore.title} at{" "}
                  <a href={LINKS.immocore} {...ext} className="ar-link">
                    immocore
                  </a>
                  <span className="ar-dim"> · since {immocore.from}</span>
                </dd>
              </div>
            )}
            {lab && (
              <div>
                <dt>GUILD</dt>
                <dd>
                  <a href={LINKS.research} {...ext} className="ar-link">
                    {lab.title}
                  </a>
                  <span className="ar-dim"> · open source</span>
                </dd>
              </div>
            )}
            <div>
              <dt>MAIN WEAPONS</dt>
              <dd>{STACK.daily.join(" · ")}</dd>
            </div>
          </dl>
        </div>
      </div>

      <ul className="ar-stats" aria-label="Stats">
        <li>
          <span className="ar-stat-val">
            <Counter to={stats.projects} start={booted} />
          </span>
          <span className="ar-stat-label">PROJECTS</span>
        </li>
        <li>
          <span className="ar-stat-val">
            <span className="ar-star" aria-hidden="true">
              ★
            </span>
            <Counter to={stats.stars} start={booted} />
          </span>
          <span className="ar-stat-label">GITHUB STARS</span>
        </li>
        <li>
          <span className="ar-stat-val">
            <Counter to={stats.languages.length} start={booted} />
          </span>
          <span className="ar-stat-label">LANGUAGES</span>
        </li>
        <li>
          <span className="ar-stat-val">{stats.codingSince}</span>
          <span className="ar-stat-label">CODING SINCE</span>
        </li>
      </ul>
    </section>
  );
};

const MODES = [
  { id: "ar-story", label: "STORY MODE", hint: "where I come from" },
  { id: "ar-moves", label: "COMMAND LIST", hint: "what I do" },
  { id: "ar-scores", label: "HIGH SCORES", hint: "most-starred" },
  { id: "ar-bonus", label: "BONUS STAGES", hint: "side quests" },
  { id: "ar-continue", label: "CONTINUE?", hint: "say hello" },
];

const Attract: React.FC<{ booted: boolean }> = ({ booted }) => {
  const reduce = useReducedMotion();
  return (
    <section className="ar-section ar-attract" aria-labelledby="ar-attract-h">
      <div className="ar-dialog">
        <h2 className="ar-dialog-name" id="ar-attract-h">
          LUKAS<span className="ar-dim">:</span>
        </h2>
        {PERSON.bio.map((p, i) => (
          <motion.p
            key={i}
            className="ar-dialog-text"
            initial={reduce ? false : { opacity: 0, x: -6 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ delay: 0.1 + i * 0.25, duration: 0.4 }}
          >
            {p}
          </motion.p>
        ))}
        <span className="ar-dialog-more" aria-hidden="true">
          ▼
        </span>
      </div>

      <nav className="ar-modes" aria-label="Game modes">
        <button type="button" className={`ar-press-start ${booted && !reduce ? "is-blinking" : ""}`} onClick={() => scrollToId("ar-story")}>
          PRESS START
        </button>
        <ul>
          {MODES.map((m) => (
            <li key={m.id}>
              <a
                href={`#${m.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToId(m.id);
                }}
                className="ar-mode"
              >
                <span className="ar-mode-cursor" aria-hidden="true">
                  ▸
                </span>
                <span>{m.label}</span>
                <span className="ar-mode-hint">{m.hint}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
};

const MapScenery: React.FC = () => (
  <svg className="ar-map-svg" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="ar-sun" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fffaaa" />
        <stop offset="1" stopColor="#f0486c" />
      </linearGradient>
    </defs>
    <g opacity="0.85">
      <circle cx="500" cy="160" r="80" fill="url(#ar-sun)" />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x="410" y={172 + i * 11} width="180" height={2 + i * 1.6} fill="#130c22" />
      ))}
    </g>
    <path
      d="M0 176 h40 v-12 h30 v-20 h30 v-16 h30 v20 h40 v16 h50 v-30 h30 v-22 h30 v28 h40 v20 h70 v-14 h40 v-26 h30 v-20 h30 v24 h40 v30 h60 v-18 h40 v-30 h30 v-14 h30 v26 h40 v20 h50 v-24 h30 v-20 h30 v30 h40 v20 h30 V300 H0Z"
      fill="#3a212d"
    />
    <path
      d="M0 204 h60 v-14 h40 v-10 h50 v14 h70 v-18 h50 v20 h80 v-12 h60 v16 h90 v-20 h50 v14 h70 v-10 h60 v18 h80 v-16 h60 v12 h80 V300 H0Z"
      fill="#6e4555"
      opacity="0.8"
    />
    <rect x="0" y="214" width="1000" height="86" fill="#1a1030" />
    <g stroke="#ff7ae0" strokeWidth="1.5" opacity="0.5" vectorEffect="non-scaling-stroke">
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const y = 214 + Math.pow(i / 5, 1.8) * 86;
        return <line key={`h${i}`} x1="0" x2="1000" y1={y} y2={y} vectorEffect="non-scaling-stroke" />;
      })}
      {Array.from({ length: 17 }, (_, i) => {
        const x = (i / 16) * 1000;
        return <line key={`v${i}`} x1={500 + (x - 500) * 0.35} y1="214" x2={500 + (x - 500) * 2.2} y2="300" vectorEffect="non-scaling-stroke" />;
      })}
    </g>
  </svg>
);

const StoryMode: React.FC = () => {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState(TIMELINE.length - 1);
  const [tilt, setTilt] = useState<{ dir: "l" | "r"; n: number } | null>(null);
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const e = TIMELINE[stage];
  const k = KIND[e.kind];

  const select = (n: number, focus = false) => {
    setStage(n);
    if (focus) nodeRefs.current[n]?.focus();
  };
  const go = (dir: -1 | 1, focus = false) => {
    setTilt((t) => ({ dir: dir < 0 ? "l" : "r", n: (t?.n ?? 0) + 1 }));
    select((stage + dir + TIMELINE.length) % TIMELINE.length, focus);
  };
  useEffect(() => {
    if (!tilt) return;
    const t = setTimeout(() => setTilt(null), 240);
    return () => clearTimeout(t);
  }, [tilt]);

  const onKey = (ev: React.KeyboardEvent) => {
    if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
      ev.preventDefault();
      go(1, true);
    } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
      ev.preventDefault();
      go(-1, true);
    } else if (ev.key === "Home") {
      ev.preventDefault();
      select(0, true);
    } else if (ev.key === "End") {
      ev.preventDefault();
      select(TIMELINE.length - 1, true);
    }
  };

  const pts = NODE_POS.map(([x, y]) => `${x * 10},${y * 3}`);

  return (
    <section id="ar-story" className="ar-section ar-story" aria-labelledby="ar-story-h">
      <Heading
        id="ar-story-h"
        kicker="STORY MODE"
        note={
          <>
            {TIMELINE.length} stages, from {TIMELINE[0].from} to now. Pick one on the map, or use the joystick.
          </>
        }
      >
        Where I come from
      </Heading>

      <div className="ar-map">
        <MapScenery />
        <svg className="ar-map-path" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={pts.join(" ")} className="ar-path-all" vectorEffect="non-scaling-stroke" />
          <polyline points={pts.slice(0, stage + 1).join(" ")} className="ar-path-done" vectorEffect="non-scaling-stroke" />
        </svg>
        <p className="ar-map-title" aria-hidden="true">
          WORLD MAP · {PERSON.basedIn.toUpperCase()}
        </p>
        <ol className="ar-nodes" onKeyDown={onKey} aria-label="Stages">
          {TIMELINE.map((ev, i) => {
            const active = i === stage;
            return (
              <li key={ev.title} className="ar-node-li" style={{ "--x": `${NODE_POS[i][0]}%`, "--y": `${NODE_POS[i][1]}%` } as React.CSSProperties}>
                <button
                  ref={(el) => {
                    nodeRefs.current[i] = el;
                  }}
                  type="button"
                  aria-pressed={active}
                  aria-controls="ar-stage-panel"
                  tabIndex={active ? 0 : -1}
                  onClick={() => select(i)}
                  className={`ar-node ${active ? "is-active" : ""} ${i < stage ? "is-cleared" : ""} ${KIND[ev.kind].cls}`}
                >
                  <span className="ar-node-dot" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="ar-node-text">
                    <span className="ar-node-year">{span(ev)}</span>
                    <span className="ar-node-name">{mapLabel(ev)}</span>
                    <span className="ar-node-full">{ev.title}</span>
                  </span>
                  {active && (
                    <motion.span
                      layoutId={reduce ? undefined : "ar-p1-marker"}
                      className="ar-node-marker"
                      aria-hidden="true"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    >
                      1P
                    </motion.span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="ar-story-bottom">
        <div id="ar-stage-panel" className="ar-stage" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={stage}
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? undefined : { opacity: 0, transition: { duration: 0.1 } }}
              transition={{ duration: 0.15 }}
              className="ar-stage-inner"
            >
              {!reduce && (
                <motion.div
                  className="ar-stage-wipe"
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ delay: 0.25, duration: 0.35, ease: [0.7, 0, 0.3, 1] }}
                  aria-hidden="true"
                >
                  <span>STAGE {stage + 1}</span>
                </motion.div>
              )}
              <div className="ar-stage-head">
                <span className="ar-stage-num">STAGE {stage + 1}</span>
                <span className={`ar-kind ${k.cls}`}>{k.label}</span>
                <span className="ar-stage-years">{span(e)}</span>
                {e.place && <span className="ar-stage-place"><span className="ar-glyph" aria-hidden="true">◆</span> {e.place}</span>}
              </div>
              <h3 className="ar-stage-title">{e.title}</h3>
              {e.org && (
                <p className="ar-stage-org">
                  {e.url ? (
                    <a href={e.url} {...ext} className="ar-link">
                      {e.org}
                    </a>
                  ) : (
                    e.org
                  )}
                </p>
              )}
              <p className="ar-stage-text">{e.text}</p>
              {e.highlights && e.highlights.length > 0 && (
                <div className="ar-items">
                  <p className="ar-items-label">ITEMS COLLECTED</p>
                  <ul>
                    {e.highlights.map((h) => (
                      <li key={h.label}>
                        <span className="ar-item-icon" aria-hidden="true" />
                        {h.url ? (
                          <a href={h.url} {...ext} className="ar-link">
                            {h.label}
                          </a>
                        ) : (
                          <span>{h.label}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p className={`ar-stage-status ${e.to === "now" ? "is-live" : ""}`}>
                {e.to === "now" ? (
                  <>
                    <span className="ar-glyph" aria-hidden="true">▶</span> IN PROGRESS
                  </>
                ) : e.kind === "milestone" ? (
                  <>
                    <span className="ar-star" aria-hidden="true">★</span> BOSS DEFEATED
                  </>
                ) : (
                  <>
                    <span className="ar-glyph" aria-hidden="true">✓</span> STAGE CLEAR
                  </>
                )}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="ar-deck" role="group" aria-label="Stage select">
          <div className={`ar-stick ${tilt ? `tilt-${tilt.dir}` : ""}`} aria-hidden="true">
            <span className="ar-stick-base" />
            <span className="ar-stick-shaft" />
            <span className="ar-stick-ball" />
          </div>
          <div className="ar-deck-btns">
            <button type="button" className="ar-deck-btn" onClick={() => go(-1)} aria-label="Previous stage">
              ◀
            </button>
            <span className="ar-deck-count">
              {stage + 1}/{TIMELINE.length}
            </span>
            <button type="button" className="ar-deck-btn" onClick={() => go(1)} aria-label="Next stage">
              ▶
            </button>
          </div>
          <p className="ar-deck-hint" aria-hidden="true">
            OR ← → ON THE MAP
          </p>
        </div>
      </div>
    </section>
  );
};

const MoveList: React.FC = () => (
  <section id="ar-moves" className="ar-section ar-moves" aria-labelledby="ar-moves-h">
    <Heading
      id="ar-moves-h"
      kicker="COMMAND LIST · LUKAS"
      note="Basic moves are the daily stack. Special moves are real projects, each linked. The inputs are just for show."
    >
      What I do
    </Heading>

    <div className="ar-moves-grid">
      <div className="ar-moves-basic">
        <h3 className="ar-h3">BASIC MOVES</h3>
        <ul className="ar-movelist">
          {BASIC.map((m) => (
            <li key={m.name} className="ar-move-basic">
              <span className="ar-move-name">{m.name}</span>
              <Inputs seq={m.seq} />
            </li>
          ))}
        </ul>
        <h3 className="ar-h3 ar-mt">ALSO EQUIPPED</h3>
        <ul className="ar-chips">
          {STACK.also.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <div className="ar-legend" aria-hidden="true">
          <span className="ar-btn-glyph ar-btn-A">A</span>
          <span className="ar-btn-glyph ar-btn-B">B</span>
          <span className="ar-btn-glyph ar-btn-C">C</span>
          <span className="ar-btn-glyph ar-btn-D">D</span>
          <span className="ar-legend-text">PANEL BUTTONS</span>
        </div>
      </div>

      <div className="ar-moves-special">
        <h3 className="ar-h3">SPECIAL MOVES</h3>
        <ul className="ar-specials">
          {SPECIALS.map((s) => {
            const p = findProject(s.project);
            if (!p) return null;
            const url = urlOf(p);
            return (
              <li key={s.project} className={`ar-special ${s.super ? "is-super" : ""}`}>
                {s.super && <span className="ar-super-tag">{s.super}</span>}
                <div className="ar-special-top">
                  {url ? (
                    <a href={url} {...ext} className="ar-special-name">
                      {displayName(p.name)}
                      <span className="ar-ext" aria-hidden="true">
                        ↗
                      </span>
                    </a>
                  ) : (
                    <span className="ar-special-name">{displayName(p.name)}</span>
                  )}
                </div>
                <Inputs seq={s.seq} />
                <p className="ar-special-desc">{firstSentence(p.description)}</p>
                <p className="ar-special-meta">
                  {p.date.slice(0, 4)}
                  {p.technology && <> · {p.technology}</>}
                  {p.stars ? (
                    <>
                      {" "}
                      · <span className="ar-star">★</span> {p.stars}
                    </>
                  ) : null}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  </section>
);

const HighScores: React.FC = () => {
  const stats = useAboutStats();
  const reduce = useReducedMotion();
  return (
    <section id="ar-scores" className="ar-section ar-scores" aria-labelledby="ar-scores-h">
      <Heading id="ar-scores-h" kicker="HALL OF FAME" note="The most-starred projects. Score = GitHub stars.">
        High scores
      </Heading>
      <div className="ar-table-wrap">
        <table className="ar-table">
          <thead>
            <tr>
              <th scope="col">RANK</th>
              <th scope="col">SCORE</th>
              <th scope="col">NAME</th>
              <th scope="col" className="ar-hide-sm">
                YEAR
              </th>
            </tr>
          </thead>
          <tbody>
            {stats.mostStarred.map((p, i) => {
              const url = p.githubUrl || urlOf(p);
              const s = p.stars ?? 0;
              return (
                <motion.tr
                  key={p.name}
                  className={`ar-rank-${i + 1}`}
                  initial={reduce ? false : { opacity: 0, x: -14 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-30px" }}
                  transition={{ delay: i * 0.12, duration: 0.25 }}
                >
                  <td className="ar-td-rank">{RANKS[i]}</td>
                  <td className="ar-td-score">
                    <span className="ar-score-zeros" aria-hidden="true">
                      {"0".repeat(Math.max(0, 6 - String(s).length))}
                    </span>
                    {s}
                    <span className="sr-only"> stars</span>
                  </td>
                  <td className="ar-td-name">
                    {url ? (
                      <a href={url} {...ext} className="ar-link-plain">
                        {displayName(p.name)}
                      </a>
                    ) : (
                      displayName(p.name)
                    )}
                    <span className="ar-td-desc">{firstSentence(p.description)}</span>
                  </td>
                  <td className="ar-td-year ar-hide-sm">{p.date.slice(0, 4)}</td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
        <p className="ar-table-foot">
          TOTAL <span className="ar-star">★</span> {stats.stars} ACROSS {stats.projects} PROJECTS ·{" "}
          <a href={LINKS.github} {...ext} className="ar-link">
            github.com/capevace
          </a>
        </p>
      </div>
    </section>
  );
};

const BonusStages: React.FC = () => (
  <section id="ar-bonus" className="ar-section ar-bonus" aria-labelledby="ar-bonus-h">
    <Heading id="ar-bonus-h" kicker="BONUS STAGES" note="Themes I keep coming back to, and the projects behind each one.">
      Side quests
    </Heading>
    <ul className="ar-carts">
      {THEMES.map((t, i) => (
        <li key={t.theme} className={`ar-cart ar-cart-${i % 4}`}>
          <span className="ar-cart-label">
            <span className="ar-cart-num">BONUS {i + 1}</span>
          </span>
          <h3 className="ar-cart-title">{t.theme}</h3>
          <ul className="ar-cart-list">
            {t.projects.map((name) => {
              const url = urlOf(findProject(name));
              return (
                <li key={name}>
                  {url ? (
                    <a href={url} {...ext} className="ar-link-plain">
                      {displayName(name)}
                    </a>
                  ) : (
                    <span>{displayName(name)}</span>
                  )}
                </li>
              );
            })}
          </ul>
          <span className="ar-cart-pins" aria-hidden="true" />
        </li>
      ))}
    </ul>
  </section>
);

const Continue: React.FC<{ navigate: (p: string) => void; onCoin: () => void; onExit: () => void }> = ({ navigate, onCoin, onExit }) => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  const [n, setN] = useState(9);
  useEffect(() => {
    if (!inView || reduce || n <= 0) return;
    const t = setTimeout(() => setN((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [inView, reduce, n]);

  return (
    <section id="ar-continue" className="ar-section ar-continue" aria-labelledby="ar-continue-h">
      <div ref={ref} className="ar-continue-box">
        <h2 id="ar-continue-h" className="ar-continue-h">
          CONTINUE?
        </h2>
        <div className="ar-countdown" aria-hidden="true">
          {n > 0 ? (
            <motion.span key={n} initial={reduce ? false : { scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.25 }}>
              {n}
            </motion.span>
          ) : (
            <motion.span className="ar-gameover" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              GAME OVER?
            </motion.span>
          )}
        </div>
        <p className="ar-continue-sub">{n > 0 ? "There’s a lot more to play." : "Not quite. The buttons still work."}</p>

        <div className="ar-continue-actions">
          <button type="button" className="ar-cta ar-cta-yes" onClick={() => navigate("/projects")}>
            <span className="ar-btn-glyph ar-btn-A" aria-hidden="true">
              A
            </span>
            YES: ALL PROJECTS
          </button>
          <a href={`mailto:${LINKS.email}`} className="ar-cta ar-cta-coin" onClick={onCoin}>
            <span className="ar-coin" aria-hidden="true" />
            <span>
              INSERT COIN <span className="ar-cta-mail">{LINKS.email}</span>
            </span>
          </a>
        </div>

        <ul className="ar-continue-links">
          <li>
            <a href={LINKS.github} {...ext} className="ar-link">
              github.com/capevace
            </a>
          </li>
          <li>
            <a href={LINKS.githubOrg} {...ext} className="ar-link">
              github.com/mateffy
            </a>
          </li>
          <li>
            <a href={LINKS.research} {...ext} className="ar-link">
              mateffy.org
            </a>
          </li>
          <li>
            <a href={LINKS.twitter} {...ext} className="ar-link">
              twitter @capevace
            </a>
          </li>
          <li>
            <button type="button" onClick={onExit} className="ar-link ar-link-btn">
              NO: back home
            </button>
          </li>
        </ul>
      </div>
    </section>
  );
};

// ── Cabinet ─────────────────────────────────────────────────────────────────

export const Arcade: React.FC<AboutVariantProps> = ({ onClose, navigate }) => {
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const [boot, setBoot] = useState<"pending" | "on" | "off">("pending");
  const [credits, setCredits] = useState(0);
  const endBoot = useCallback(() => setBoot("off"), []);

  useEffect(() => {
    setBoot(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "off" : "on");
  }, []);

  const coin = () => setCredits((c) => Math.min(99, c + 1));
  const restart = () => {
    const scroller = rootRef.current?.closest(".about-scroller");
    scroller?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    if (!reduce) setBoot("on");
  };

  return (
    <div ref={rootRef} className="ar-root">
      <h1 className="sr-only">About {PERSON.name}</h1>
      <div className="ar-cabinet">
        <div className="ar-marquee" aria-hidden="true">
          <div className="ar-marquee-sun" />
          <div className="ar-marquee-grid" />
          <span className="ar-marquee-side ar-marquee-l">1 PLAYER</span>
          <p className="ar-marquee-title">
            <span>Lukas</span> <span>Mateffy</span>
          </p>
          <span className="ar-marquee-side ar-marquee-r">{PERSON.title.toUpperCase()}</span>
        </div>
        <div className="ar-speakers" aria-hidden="true">
          <span className="ar-grille" />
          <span className="ar-speaker-label">◆ PLAYER 1 ◆</span>
          <span className="ar-grille" />
        </div>

        <div className="ar-bezel">
          <div className="ar-screen">
            <div className="ar-screen-content">
              <PlayerSelect booted={boot === "off"} credits={credits} onExit={onClose} />
              <Attract booted={boot === "off"} />
              <StoryMode />
              <MoveList />
              <HighScores />
              <BonusStages />
              <Continue navigate={navigate} onCoin={coin} onExit={onClose} />
            </div>
            <AnimatePresence>{boot === "on" && <Boot onDone={endBoot} />}</AnimatePresence>
            <div className="ar-crt" aria-hidden="true" />
          </div>
        </div>

        <div className="ar-panel">
          <div className="ar-panel-top">
            <div className="ar-panel-stick" aria-hidden="true">
              <span className="ar-stick-base" />
              <span className="ar-stick-shaft" />
              <span className="ar-stick-ball" />
            </div>
            <div className="ar-panel-buttons">
              <button type="button" className="ar-pbtn" onClick={restart}>
                <span className="ar-pbtn-cap ar-cap-yellow" aria-hidden="true" />
                <span className="ar-pbtn-label">1P START</span>
              </button>
              <button type="button" className="ar-pbtn" onClick={() => navigate("/projects")}>
                <span className="ar-pbtn-cap ar-cap-pink" aria-hidden="true" />
                <span className="ar-pbtn-label">PROJECTS</span>
              </button>
              <a href={`mailto:${LINKS.email}`} className="ar-pbtn" onClick={coin}>
                <span className="ar-pbtn-cap ar-cap-orange" aria-hidden="true" />
                <span className="ar-pbtn-label">EMAIL</span>
              </a>
              <a href={LINKS.github} {...ext} className="ar-pbtn">
                <span className="ar-pbtn-cap ar-cap-purple" aria-hidden="true" />
                <span className="ar-pbtn-label">GITHUB</span>
              </a>
              <button type="button" className="ar-pbtn" onClick={onClose}>
                <span className="ar-pbtn-cap ar-cap-cream" aria-hidden="true" />
                <span className="ar-pbtn-label">HOME</span>
              </button>
            </div>
          </div>
          <div className="ar-panel-front" aria-hidden="true" />
        </div>

        <div className="ar-door">
          <a href={`mailto:${LINKS.email}`} className="ar-slot" onClick={coin} aria-label={`Insert coin: email ${LINKS.email}`}>
            <span className="ar-slot-lit" aria-hidden="true">
              INSERT
              <br />
              COIN
            </span>
            <span className="ar-slot-hole" aria-hidden="true" />
          </a>
          <a href={`mailto:${LINKS.email}`} className="ar-slot ar-hide-sm" onClick={coin} aria-hidden="true" tabIndex={-1}>
            <span className="ar-slot-lit">
              SAY
              <br />
              HELLO
            </span>
            <span className="ar-slot-hole" />
          </a>
        </div>
      </div>
      <div className="ar-floor-shadow" aria-hidden="true" />
    </div>
  );
};
