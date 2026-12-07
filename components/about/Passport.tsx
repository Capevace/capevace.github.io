import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AboutVariantProps } from "./AboutShell";
import { LINKS, PERSON, STACK, THEMES, TIMELINE, findProject, useAboutStats } from "./aboutData";
import type { LifeEvent } from "./aboutData";
import { yearOf } from "../projects/shared";
import "./passport.css";

// "Passport of Software": a fictional travel document. Everything printed on
// it comes from aboutData; the document furniture (serial 127.0.0.1, the
// "valid for all stacks" microprint, page numbers) is decoration.

// ── Machine readable zone (ICAO 9303 style, check digits 7-3-1) ─────────────

const mrzChar = (c: string) => (/\d/.test(c) ? +c : c === "<" ? 0 : c.charCodeAt(0) - 55);
const checkDigit = (s: string) => String([...s].reduce((sum, c, i) => sum + mrzChar(c) * [7, 3, 1][i % 3], 0) % 10);
const mrzText = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "<");
const fill = (s: string, n: number) => (s + "<".repeat(n)).slice(0, n);
const CODING_SINCE = 2013;
const MRZ_1 = fill(`P<SFT${mrzText(PERSON.familyName)}<<${mrzText(PERSON.givenName)}`, 44);
const MRZ_2_BODY = fill(`${STACK.daily.map(mrzText).join("<")}<<${CODING_SINCE}`, 43);
const MRZ_2 = MRZ_2_BODY + checkDigit(MRZ_1 + MRZ_2_BODY);

// ── Guilloché patterns, computed once (pure, SSR-safe) ─────────────────────

const f1 = (n: number) => n.toFixed(1);

/** Spirograph curve (hypotrochoid) as an SVG path */
function hypotrochoid(R: number, r: number, d: number, cx: number, cy: number, scale: number, turns: number, rot = 0) {
  const steps = 360 * turns;
  let p = "";
  for (let i = 0; i <= steps; i += 2) {
    const t = (i / 360) * Math.PI * 2;
    const x = (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t);
    const y = (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t);
    const xr = x * Math.cos(rot) - y * Math.sin(rot);
    const yr = x * Math.sin(rot) + y * Math.cos(rot);
    p += `${i ? "L" : "M"}${f1(cx + xr * scale)} ${f1(cy + yr * scale)}`;
  }
  return p;
}

const svgUri = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

/** Interlaced sine bands, tiles horizontally (period divides the width) */
function waveTile(color: string, opacity: number) {
  const W = 240;
  const H = 56;
  let paths = "";
  for (let k = 0; k < 7; k++) {
    for (const fam of [0, 1]) {
      let d = "";
      for (let x = 0; x <= W; x += 4) {
        const y = k * 8 + 4 + 5 * Math.sin((x / 120) * Math.PI * 2 + k * 0.55 + fam * Math.PI);
        d += `${x ? "L" : "M"}${x} ${f1(y)}`;
      }
      paths += `<path d="${d}"/>`;
    }
  }
  return svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width=".6">${paths}</g></svg>`,
  );
}

function rosetteSvg(color: string, opacity: number) {
  let paths = "";
  for (let i = 0; i < 4; i++) paths += `<path d="${hypotrochoid(9, 4, 6.5, 100, 100, 7.2, 4, (i * Math.PI) / 18)}"/>`;
  paths += `<path d="${hypotrochoid(7, 3, 4.2, 100, 100, 5.6, 3)}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><g fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width=".5">${paths}</g></svg>`;
}

const PATTERNS = {
  wavePink: waveTile("#f0486c", 0.16),
  waveNight: waveTile("#1e1433", 0.09),
  rosette: svgUri(rosetteSvg("#f0486c", 0.5)),
  rosetteNight: svgUri(rosetteSvg("#3a212d", 0.35)),
  /** Speckle mask that makes stamps look inked by hand (rasterised once) */
  ink: svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.75"/></filter><rect width="180" height="180" filter="url(#n)"/></svg>`,
  ),
};

/** Deterministic barcode bars from a string */
function barcode(s: string) {
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  for (const ch of s + s.split("").reverse().join("")) {
    const c = ch.charCodeAt(0);
    for (let b = 0; b < 3; b++) {
      const w = 1 + ((c >> b) & 1) + ((c >> (b + 3)) & 1);
      bars.push({ x, w });
      x += w + 1 + ((c >> (b + 1)) & 1);
    }
  }
  return { bars, width: x };
}

// ── Small shared visuals ────────────────────────────────────────────────────

/** Synthwave sun emblem: striped sun, mountains, grid floor, ring */
const Emblem: React.FC<{ className?: string; stroke?: string; fill?: string; id: string }> = ({ className, stroke = "currentColor", fill = "currentColor", id }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <defs>
      <mask id={`${id}-sun`}>
        <rect width="100" height="100" fill="#fff" />
        {[50, 55, 59.5, 63.5].map((y, i) => (
          <rect key={y} x="0" y={y} width="100" height={1 + i * 0.7} fill="#000" />
        ))}
      </mask>
      <clipPath id={`${id}-ring`}>
        <circle cx="50" cy="50" r="44" />
      </clipPath>
    </defs>
    <circle cx="50" cy="50" r="47.5" fill="none" stroke={stroke} strokeWidth="1.2" />
    <circle cx="50" cy="50" r="44" fill="none" stroke={stroke} strokeWidth=".6" strokeDasharray="1 1.6" />
    <g clipPath={`url(#${id}-ring)`}>
      <circle cx="50" cy="48" r="22" fill={fill} mask={`url(#${id}-sun)`} />
      <path d="M2 70 L20 55 L29 61 L42 47 L53 58 L63 50 L76 62 L84 57 L98 70 Z" fill="none" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
      <line x1="0" y1="70" x2="100" y2="70" stroke={stroke} strokeWidth="1.2" />
      {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => (
        <line key={i} x1={50 + i * 5} y1="70" x2={50 + i * 24} y2="100" stroke={stroke} strokeWidth=".7" />
      ))}
      {[74, 79.5, 86.5, 95].map((y) => (
        <line key={y} x1="0" y1={y} x2="100" y2={y} stroke={stroke} strokeWidth=".7" />
      ))}
    </g>
  </svg>
);

const Microprint: React.FC<{ text?: string }> = ({ text = "VALID·FOR·ALL·STACKS·" }) => (
  <div className="pp-micro" aria-hidden="true">
    {text.repeat(14)}
  </div>
);

/** Field labels in several "languages", like a real passport's trilingual labels */
const Label: React.FC<{ en: string; alt?: string[] }> = ({ en, alt = [] }) => (
  <span className="pp-label">
    {en}
    {alt.length > 0 && <span> / {alt.join(" / ")}</span>}
  </span>
);

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

// ── Stamps (one per timeline stage) ────────────────────────────────────────

type StampSpec = {
  event: LifeEvent;
  shape: "circle" | "rect" | "oval" | "octagon" | "arrow" | "postmark" | "seal";
  ink: string;
  /** Position on its page, % of page size, plus rotation */
  x: number;
  y: number;
  rot: number;
  w: number;
};

const years = (e: LifeEvent) => (e.to ? `${e.from}–${e.to === "now" ? "now" : e.to}` : `${e.from}`);
const byTitle = (needle: string) => TIMELINE.find((e) => (e.org ?? "").includes(needle) || e.title.includes(needle));

// a stamp whose timeline entry no longer exists is dropped instead of crashing the page
type StampDraft = Omit<StampSpec, "event"> & { event: LifeEvent | undefined };
const STAMP_PAGES: StampSpec[][] = ([
  [
    { event: byTitle("Johanneum"), shape: "circle", ink: "#27357e", x: 5, y: 15, rot: -11, w: 50 },
    { event: byTitle("Tinkering"), shape: "rect", ink: "#d23360", x: 44, y: 33, rot: 7, w: 52 },
    { event: byTitle("B.Sc."), shape: "oval", ink: "#6a35a3", x: 3, y: 56, rot: -4, w: 58 },
  ],
  [
    { event: byTitle("immocore"), shape: "arrow", ink: "#24163f", x: 6, y: 14, rot: -5, w: 64 },
    { event: byTitle("Thesis"), shape: "postmark", ink: "#d13e8f", x: 30, y: 41, rot: 9, w: 66 },
    { event: byTitle("Research"), shape: "seal", ink: "#245f8c", x: 8, y: 66, rot: -9, w: 46 },
  ],
] as StampDraft[][]).map((page) => page.filter((s): s is StampSpec => !!s.event));

const ArcText: React.FC<{ id: string; r: number; text: string; bottom?: boolean; size: number; cx?: number; cy?: number }> = ({ id, r, text, bottom, size, cx = 100, cy = 100 }) => (
  <>
    <path
      id={id}
      d={bottom ? `M ${cx - r} ${cy} A ${r} ${r} 0 0 0 ${cx + r} ${cy}` : `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
      fill="none"
    />
    <text fontSize={size} fontWeight="800" letterSpacing="1.5" fill="currentColor">
      <textPath href={`#${id}`} startOffset="50%" textAnchor="middle" dominantBaseline={bottom ? "hanging" : "auto"}>
        {text}
      </textPath>
    </text>
  </>
);

const T: React.FC<React.SVGProps<SVGTextElement>> = (p) => <text textAnchor="middle" fill="currentColor" fontWeight="800" {...p} />;

const StampArt: React.FC<{ spec: StampSpec; uid: string }> = ({ spec, uid }) => {
  const e = spec.event;
  switch (spec.shape) {
    case "circle":
      return (
        <svg viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="94" fill="none" stroke="currentColor" strokeWidth="5" />
          <circle cx="100" cy="100" r="86" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="100" cy="100" r="54" fill="none" stroke="currentColor" strokeWidth="2" />
          <ArcText id={`${uid}-t`} r={66} text="GYMNASIUM JOHANNEUM" size={15} />
          <ArcText id={`${uid}-b`} r={66} text={`· ${(e.place ?? "").toUpperCase()} ·`} bottom size={15} />
          <T x="100" y="98" fontSize="22">ABITUR</T>
          <T x="100" y="122" fontSize="14" fontWeight="600">{years(e)}</T>
          <T x="100" y="76" fontSize="11">★ ENTRY ★</T>
        </svg>
      );
    case "rect":
      return (
        <svg viewBox="0 0 220 140">
          <rect x="4" y="4" width="212" height="132" rx="4" fill="none" stroke="currentColor" strokeWidth="5" />
          <rect x="13" y="13" width="194" height="114" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <T x="110" y="40" fontSize="13" letterSpacing="3">TINKERING &amp; OSS</T>
          <line x1="22" y1="50" x2="198" y2="50" stroke="currentColor" strokeWidth="1.5" />
          <T x="110" y="82" fontSize="30" letterSpacing="1">WEB DEV</T>
          <line x1="22" y1="94" x2="198" y2="94" stroke="currentColor" strokeWidth="1.5" />
          <T x="110" y="115" fontSize="14">ADMITTED {e.from} · OPEN</T>
        </svg>
      );
    case "oval":
      return (
        <svg viewBox="0 0 240 150">
          <ellipse cx="120" cy="75" rx="114" ry="69" fill="none" stroke="currentColor" strokeWidth="5" />
          <ellipse cx="120" cy="75" rx="104" ry="59" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
          <T x="120" y="45" fontSize="13" letterSpacing="2">LEUPHANA UNIVERSITY</T>
          <T x="120" y="82" fontSize="32">B.Sc.</T>
          <T x="120" y="101" fontSize="10" letterSpacing="1">BUSINESS INFORMATION SYSTEMS</T>
          <T x="120" y="122" fontSize="13">{e.place?.toUpperCase()} {e.from}→{String(e.to)}</T>
        </svg>
      );
    case "octagon": {
      const ring = (r: number) =>
        Array.from({ length: 8 }, (_, i) => {
          const a = (Math.PI / 8) * (2 * i + 1);
          return `${f1(100 + r * Math.cos(a))},${f1(100 + r * Math.sin(a))}`;
        }).join(" ");
      return (
        <svg viewBox="0 0 200 200">
          <polygon points={ring(94)} fill="none" stroke="currentColor" strokeWidth="5" />
          <polygon points={ring(83)} fill="none" stroke="currentColor" strokeWidth="1.5" />
          <T x="100" y="62" fontSize="13" letterSpacing="2">STUDENT UNION</T>
          <T x="100" y="108" fontSize="44">AStA</T>
          <T x="100" y="132" fontSize="13">WEBMASTER</T>
          <T x="100" y="156" fontSize="15">{years(e)}</T>
        </svg>
      );
    }
    case "arrow":
      return (
        <svg viewBox="0 0 260 120">
          <path d="M6 6 H214 L254 60 L214 114 H6 Z" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
          <path d="M15 15 H209 L243 60 L209 105 H15 Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <text x="28" y="40" fill="currentColor" fontSize="12" fontWeight="800" letterSpacing="2.5">ARRIVED {e.from} · CTO</text>
          <text x="26" y="78" fill="currentColor" fontSize="36" fontWeight="800" letterSpacing="-1">immocore</text>
          <text x="28" y="98" fill="currentColor" fontSize="11" fontWeight="700" letterSpacing="1.5">FOUNDING ENGINEER → NOW</text>
        </svg>
      );
    case "postmark":
      return (
        <svg viewBox="0 0 280 150">
          <circle cx="75" cy="75" r="68" fill="none" stroke="currentColor" strokeWidth="4" />
          <circle cx="75" cy="75" r="60" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <ArcText id={`${uid}-t`} r={47} text="THESIS SUBMITTED" size={12} cx={75} cy={75} />
          <ArcText id={`${uid}-b`} r={47} text="DATA WIZARD" bottom size={12} cx={75} cy={75} />
          <line x1="22" y1="62" x2="128" y2="62" stroke="currentColor" strokeWidth="1.5" />
          <line x1="22" y1="90" x2="128" y2="90" stroke="currentColor" strokeWidth="1.5" />
          <T x="75" y="83" fontSize="19">13.03.25</T>
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M150 ${35 + i * 20} q 16 -10 32 0 t 32 0 t 32 0 t 30 0`} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          ))}
        </svg>
      );
    case "seal": {
      let d = "";
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const r = i % 2 ? 88 : 96;
        d += `${i ? "L" : "M"}${f1(100 + r * Math.cos(a))} ${f1(100 + r * Math.sin(a))}`;
      }
      return (
        <svg viewBox="0 0 200 200">
          <path d={d + "Z"} fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
          <circle cx="100" cy="100" r="78" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="100" cy="100" r="46" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <ArcText id={`${uid}-t`} r={60} text="MÁTÉFFY SOFTWARE" size={13} />
          <ArcText id={`${uid}-b`} r={60} text="RESEARCH" bottom size={13} />
          <T x="100" y="98" fontSize="22">{e.from}</T>
          <T x="100" y="118" fontSize="11">OPEN SOURCE</T>
        </svg>
      );
    }
  }
};

// ── Pages ───────────────────────────────────────────────────────────────────

type PageKey = "cover" | "notes" | "data" | "visas1" | "visas2" | "endorse1" | "endorse2" | "customs" | "contact";

const PAGES: { key: PageKey; label: string; n?: number }[] = [
  { key: "cover", label: "Cover" },
  { key: "notes", label: "Observations", n: 1 },
  { key: "data", label: "Holder", n: 2 },
  { key: "visas1", label: "Entries", n: 3 },
  { key: "visas2", label: "Visas", n: 4 },
  { key: "endorse1", label: "Endorsements", n: 5 },
  { key: "endorse2", label: "Endorsements", n: 6 },
  { key: "customs", label: "Customs", n: 7 },
  { key: "contact", label: "Contact", n: 8 },
];
const pageIndex = (k: PageKey) => PAGES.findIndex((p) => p.key === k);

/** Desktop spreads: [left, right]; the closed booklet only has a right side */
const SPREADS: [PageKey | null, PageKey][] = [
  [null, "cover"],
  ["notes", "data"],
  ["visas1", "visas2"],
  ["endorse1", "endorse2"],
  ["customs", "contact"],
];
const TABS = [
  { label: "Cover", color: "#3a2a5c" },
  { label: "Holder", color: "#ff7ae0" },
  { label: "Entries", color: "#ffaf7b" },
  { label: "Endorsed", color: "#f2c98a" },
  { label: "Contact", color: "#d98e58" },
];
const spreadOfPage = (i: number) => Math.floor((i + 1) / 2);
const firstPageOfSpread = (s: number) => pageIndex(SPREADS[s][0] ?? SPREADS[s][1]);

const PageHead: React.FC<{ title: string; sub: string }> = ({ title, sub }) => (
  <header className="pp-head">
    <h2>{title}</h2>
    <span>{sub}</span>
  </header>
);

const PageFoot: React.FC<{ n: number }> = ({ n }) => (
  <footer className={`pp-foot ${n % 2 ? "is-l" : "is-r"}`}>
    <Microprint />
    <span className="pp-pno">{String(n).padStart(2, "0")}</span>
  </footer>
);

const Serial: React.FC = () => (
  <span className="pp-serial" aria-hidden="true">
    Nº 127·0·0·1
  </span>
);

type Ctx = {
  navigate: (p: string) => void;
  onClose: () => void;
  openStamp: string | null;
  setOpenStamp: (t: string | null) => void;
  goTo: (page: number) => void;
  stats: ReturnType<typeof useAboutStats>;
  /** Unique per rendered copy, so leaf + static duplicates keep distinct SVG ids */
  copy: string;
};

const NotesPage: React.FC = () => (
  <>
    <Serial />
    <PageHead title="Observations" sub="Remarks · /* notes */" />
    <div className="pp-ruled">
      {PERSON.bio.map((p) => (
        <p key={p}>{p}</p>
      ))}
    </div>
    <p className="pp-request">
      The bearer of this document is to be allowed to pass freely between stacks, frameworks and runtimes, and to be afforded such assistance
      as a <code>composer install</code> may require.
    </p>
    <PageFoot n={1} />
  </>
);

const Field: React.FC<{ en: string; alt?: string[]; className?: string; children: React.ReactNode }> = ({ en, alt, className, children }) => (
  <div className="pp-field">
    <dt>
      <Label en={en} alt={alt} />
    </dt>
    <dd className={className}>{children}</dd>
  </div>
);

const DataPage: React.FC<{ copy: string }> = ({ copy }) => (
  <div className="pp-data">
    <Serial />
    <div className="pp-data-head">
      <Emblem id={`${copy}-dh`} className="pp-data-emblem" />
      <div>
        <div className="pp-data-title">PASSPORT · SOFTWARE</div>
        <div className="pp-data-sub">Holder data · /** @var Developer */</div>
      </div>
    </div>
    <div className="pp-data-grid">
      <div className="pp-photo-col">
        <div className="pp-photo" style={{ backgroundImage: `${PATTERNS.rosette}, linear-gradient(180deg, #fff7e8, #ffd7a3)` }}>
          <img src={PERSON.portrait.passport} alt={`Passport photo of ${PERSON.name}`} width={480} height={600} className="pp-photo-real" />
          <div className="pp-photo-dots" aria-hidden="true" />
        </div>
        <div className="pp-holo" aria-hidden="true">
          <Emblem id={`${copy}-ho`} className="pp-holo-emblem" />
        </div>
        <div className="pp-sign">
          <span className="pp-sign-ink" aria-hidden="true">
            {PERSON.name}
          </span>
          <Label en="Holder's signature" />
        </div>
      </div>
      <dl className="pp-fields">
        <div className="pp-row">
          <Field en="Type">DEV</Field>
          <Field en="Code">SFT</Field>
          <Field en="Passport No." className="pp-red">
            127.0.0.1
          </Field>
        </div>
        <Field en="Surname" alt={["familyName", "$surname"]} className="pp-big">
          {PERSON.familyName.toUpperCase()} <small>/ {PERSON.nameAccented.split(" ")[1]}</small>
        </Field>
        <Field en="Given name" alt={["givenName", "$given"]} className="pp-big">
          {PERSON.givenName.toUpperCase()}
        </Field>
        <Field en="Title" alt={["title", "$title"]}>
          {PERSON.title}
        </Field>
        <Field en="Profession" alt={["tagline"]}>
          {PERSON.tagline}
        </Field>
        <div className="pp-row">
          <Field en="Based in" alt={["basedIn"]}>
            {PERSON.basedIn}
          </Field>
          <Field en="Coding since">{CODING_SINCE}</Field>
        </div>
        <Field en="Places of record" alt={["places[]"]}>
          {PERSON.places.join(" → ")}
        </Field>
        <Field en="Languages" alt={["stack.daily"]}>
          {STACK.daily.join(" · ")}
        </Field>
      </dl>
    </div>
    <div className="pp-data-low">
      <div className="pp-validity">
        <Field en="Valid until" alt={["expires"]}>
          ∞ · all stacks
        </Field>
        <Field en="Authority" alt={["issuer"]}>
          localhost
        </Field>
      </div>
      <div className="pp-ghost" aria-hidden="true" style={{ backgroundImage: PATTERNS.rosetteNight }}>
        <img src={PERSON.portrait.passport} alt="" width={480} height={600} className="pp-ghost-real" />
      </div>
    </div>
    <div className="pp-mrz" role="img" aria-label="Machine readable zone (decorative)">
      <div>{MRZ_1}</div>
      <div>{MRZ_2}</div>
    </div>
  </div>
);

const VisaPage: React.FC<{ which: 0 | 1; ctx: Ctx }> = ({ which, ctx }) => (
  <>
    <Serial />
    <PageHead title={which ? "Visas" : "Entries"} sub={which ? "Residence permits · → now" : "Arrivals · since 2009"} />
    <div className="pp-stamps">
      {STAMP_PAGES[which].map((s, i) => {
        const open = ctx.openStamp === s.event.title;
        return (
          <button
            key={s.event.title}
            type="button"
            className={`pp-stamp${open ? " is-open" : ""}`}
            style={
              {
                left: `${s.x}%`,
                top: `${s.y}%`,
                width: `${s.w}%`,
                color: s.ink,
                "--rot": `${s.rot}deg`,
                "--mask": PATTERNS.ink,
                "--mpos": `${i * 47}px ${i * 31}px`,
              } as React.CSSProperties
            }
            aria-expanded={open}
            aria-label={`${s.event.title}${s.event.org ? `, ${s.event.org}` : ""}, ${years(s.event)}. Show entry record`}
            onClick={() => ctx.setOpenStamp(open ? null : s.event.title)}
          >
            <StampArt spec={s} uid={`${ctx.copy}-s${which}${i}`} />
          </button>
        );
      })}
    </div>
    {which === 0 && <p className="pp-hint">↳ tap a stamp to read its entry record</p>}
    <PageFoot n={3 + which} />
  </>
);

const ALL_STAMPS = STAMP_PAGES.flat();

const EntrySlip: React.FC<{ title: string; onClose: () => void }> = ({ title, onClose }) => {
  const spec = ALL_STAMPS.find((s) => s.event.title === title)!;
  const e = spec.event;
  const no = TIMELINE.indexOf(e) + 1;
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), [title]);
  return (
    <div className="pp-slip" role="dialog" aria-label={`Entry record: ${e.title}`} style={{ "--ink": spec.ink } as React.CSSProperties}>
      <div className="pp-clip" aria-hidden="true" />
      <div className="pp-slip-top">
        <span>Entry record Nº {String(no).padStart(2, "0")}</span>
        <button ref={ref} type="button" onClick={onClose} aria-label="Close entry record">
          ✕
        </button>
      </div>
      <div className="pp-slip-years">{years(e)}</div>
      <h3>{e.title}</h3>
      {(e.org || e.url) && (
        <div className="pp-slip-org">
          {e.url ? (
            <a href={e.url} {...ext}>
              {e.org ?? e.url.replace("https://", "")} ↗
            </a>
          ) : (
            e.org
          )}
          {e.place && e.org && !e.org.includes(e.place) ? ` · ${e.place}` : ""}
        </div>
      )}
      <p>{e.text}</p>
      {e.highlights && (
        <ul>
          {e.highlights.map((h) => (
            <li key={h.label}>
              {h.url ? (
                <a href={h.url} {...ext}>
                  {h.label} ↗
                </a>
              ) : (
                h.label
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="pp-slip-kind">{e.kind}</div>
    </div>
  );
};

const EndorsePage: React.FC<{ which: 0 | 1 }> = ({ which }) => (
  <>
    <Serial />
    <PageHead title="Endorsements" sub={which ? "Amendments · continued" : "The holder is endorsed for"} />
    <ol className="pp-endorse" start={which * 4 + 1}>
      {THEMES.slice(which * 4, which * 4 + 4).map((t, i) => {
        const n = which * 4 + i + 1;
        return (
          <li key={t.theme} style={{ backgroundImage: PATTERNS.waveNight }}>
            <div className="pp-endorse-no" aria-hidden="true">
              {String(n).padStart(2, "0")}
            </div>
            <div className="pp-endorse-body">
              <h3>{t.theme}</h3>
              <p>
                {t.projects.map((name, k) => {
                  const p = findProject(name);
                  const url = p?.publicUrl ?? p?.githubUrl;
                  return (
                    <React.Fragment key={name}>
                      {k > 0 && <span className="pp-sep"> · </span>}
                      {url ? (
                        <a href={url} {...ext}>
                          {name}
                        </a>
                      ) : (
                        <span>{name}</span>
                      )}
                      {p && <sup>’{String(yearOf(p)).slice(2)}</sup>}
                    </React.Fragment>
                  );
                })}
              </p>
            </div>
            <div className="pp-endorse-seal" aria-hidden="true">
              <span>{t.projects.length}</span>
              <small>proj</small>
            </div>
          </li>
        );
      })}
    </ol>
    <PageFoot n={5 + which} />
  </>
);

const CustomsPage: React.FC<{ ctx: Ctx }> = ({ ctx }) => {
  const s = ctx.stats;
  return (
    <>
      <Serial />
      <PageHead title="Customs" sub="Declaration of goods carried" />
      <ul className="pp-declare">
        <li>
          <span className="pp-box" aria-hidden="true">✕</span>
          <span>
            <b>{s.projects}</b> projects carried, the oldest from <b>{s.firstProjectYear}</b>
          </span>
        </li>
        <li>
          <span className="pp-box" aria-hidden="true">✕</span>
          <span>
            <b>{s.stars.toLocaleString("en-US")}</b> GitHub stars, no commercial value
          </span>
        </li>
        <li>
          <span className="pp-box" aria-hidden="true">✕</span>
          <span>
            written in <b>{s.languages.length}</b> languages:
            <span className="pp-declare-langs"> {s.languages.join(", ")}</span>
          </span>
        </li>
      </ul>
      <div className="pp-form">
        <Label en="Daily use" alt={["stack.daily"]} />
        <div className="pp-form-line">{STACK.daily.join(", ")}</div>
        <Label en="Also carried" alt={["stack.also"]} />
        <div className="pp-form-line">{STACK.also.join(", ")}</div>
      </div>
      <div className="pp-freq-label">
        <Label en="Most visited" alt={["by stars"]} />
      </div>
      <ol className="pp-freq">
        {s.mostStarred.map((p) => (
          <li key={p.name}>
            <a href={p.publicUrl ?? p.githubUrl ?? undefined} {...ext}>
              {p.name}
            </a>
            <span className="pp-dots" aria-hidden="true" />
            <span>★ {p.stars}</span>
          </li>
        ))}
      </ol>
      <div className="pp-cleared" aria-hidden="true">
        <span>CLEARED</span>
        <small>nothing to declare · open source</small>
      </div>
      <PageFoot n={7} />
    </>
  );
};

const ContactPage: React.FC<{ ctx: Ctx }> = ({ ctx }) => {
  const code = useMemo(() => barcode("/PROJECTS"), []);
  const rows: { k: string; v: string; href: string }[] = [
    { k: "Email", v: LINKS.email, href: `mailto:${LINKS.email}` },
    { k: "GitHub", v: "@" + LINKS.github.split("/").pop(), href: LINKS.github },
    { k: "GitHub org", v: LINKS.githubOrg.replace("https://", ""), href: LINKS.githubOrg },
    { k: "Twitter", v: "@" + LINKS.twitter.split("/").pop(), href: LINKS.twitter },
    { k: "Research", v: LINKS.research.replace("https://", ""), href: LINKS.research },
    { k: "Company", v: LINKS.immocore.replace("https://", ""), href: LINKS.immocore },
  ];
  return (
    <>
      <Serial />
      <PageHead title="In case of emergency" sub="contact:" />
      <dl className="pp-contact">
        {rows.map((r) => (
          <div key={r.k}>
            <dt>
              <Label en={r.k} />
            </dt>
            <dd>
              <a href={r.href} {...(r.href.startsWith("mailto") ? {} : ext)}>
                {r.v}
              </a>
            </dd>
          </div>
        ))}
      </dl>
      <button type="button" className="pp-tag" onClick={() => ctx.navigate("/projects")}>
        <span className="pp-tag-hole" aria-hidden="true" />
        <span className="pp-tag-small">Baggage claim · dest.</span>
        <span className="pp-tag-dest">/projects</span>
        <span className="pp-tag-cta">Continue to Projects →</span>
        <svg className="pp-tag-bars" viewBox={`0 0 ${code.width} 20`} preserveAspectRatio="none" aria-hidden="true">
          {code.bars.map((b, i) => (
            <rect key={i} x={b.x} y="0" width={b.w} height="20" />
          ))}
        </svg>
      </button>
      <div className="pp-depart" aria-hidden="true" style={{ "--mask": PATTERNS.ink } as React.CSSProperties}>
        <span>Departure</span>
        <b>/about → /projects</b>
        <small>gate ↗ · boarding now</small>
      </div>
      <div className="pp-end-links">
        <button type="button" onClick={() => ctx.goTo(0)}>
          ↺ Close passport
        </button>
        <button type="button" onClick={ctx.onClose}>
          ← Return home
        </button>
      </div>
      <PageFoot n={8} />
    </>
  );
};

const Cover: React.FC<{ copy: string; onOpen: () => void }> = ({ copy, onOpen }) => (
  <div className="pp-cover">
    <div className="pp-cover-top">127.0.0.1 · localhost</div>
    <Emblem id={`${copy}-cv`} className="pp-cover-emblem" stroke="url(#pp-gold)" fill="url(#pp-gold)" />
    <div className="pp-cover-title">
      <span className="pp-cover-pass">PASSPORT</span>
      <span className="pp-cover-soft font-['Lazer84',sans-serif]">Software</span>
    </div>
    <div className="pp-cover-name">{PERSON.name}</div>
    <svg className="pp-cover-chip" viewBox="0 0 40 26" aria-hidden="true">
      <rect x="1" y="1" width="38" height="24" rx="4" fill="none" stroke="url(#pp-gold)" strokeWidth="1.6" />
      <circle cx="20" cy="13" r="5.5" fill="none" stroke="url(#pp-gold)" strokeWidth="1.6" />
      <path d="M1 13 H14.5 M25.5 13 H39" stroke="url(#pp-gold)" strokeWidth="1.6" />
    </svg>
    <button type="button" className="pp-cover-open" onClick={onOpen}>
      Open passport →
    </button>
  </div>
);

// ── The booklet ─────────────────────────────────────────────────────────────

type Flip = { from: number; to: number };

const useIsNarrow = () => {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 760px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow;
};

const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const Passport: React.FC<AboutVariantProps> = ({ onClose, navigate }) => {
  const narrow = useIsNarrow();
  const stats = useAboutStats();
  // Position is tracked as a page index, so the view survives switching
  // between the spread (desktop) and single-page (mobile) layouts.
  const [page, setPage] = useState(0);
  const [flip, setFlip] = useState<Flip | null>(null);
  const [openStamp, setOpenStamp] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const touch = useRef<number | null>(null);

  const view = narrow ? page : spreadOfPage(page);
  const count = narrow ? PAGES.length : SPREADS.length;

  const goView = useCallback(
    (to: number) => {
      if (flip || to === view || to < 0 || to >= count) return;
      setOpenStamp(null);
      setAnnounce(narrow ? `Page ${to + 1} of ${count}: ${PAGES[to].label}` : `Spread ${to + 1} of ${count}: ${TABS[to].label}`);
      setPage(narrow ? to : firstPageOfSpread(to));
      if (!prefersReducedMotion()) setFlip({ from: view, to });
    },
    [flip, view, count, narrow],
  );
  const goTo = useCallback((p: number) => goView(narrow ? p : spreadOfPage(p)), [goView, narrow]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") goView(view + 1);
      else if (e.key === "ArrowLeft") goView(view - 1);
      else if (e.key === "Escape" && openStamp) setOpenStamp(null);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goView, view, openStamp]);

  const renderPage = (key: PageKey | null, copy: string) => {
    if (!key) return null;
    const c: Ctx = { navigate, onClose, openStamp, setOpenStamp, goTo, stats, copy };
    const pg = PAGES[pageIndex(key)];
    let body: React.ReactNode;
    switch (key) {
      case "cover":
        body = <Cover copy={copy} onOpen={() => goView(1)} />;
        break;
      case "notes":
        body = <NotesPage />;
        break;
      case "data":
        body = <DataPage copy={copy} />;
        break;
      case "visas1":
        body = <VisaPage which={0} ctx={c} />;
        break;
      case "visas2":
        body = <VisaPage which={1} ctx={c} />;
        break;
      case "endorse1":
        body = <EndorsePage which={0} />;
        break;
      case "endorse2":
        body = <EndorsePage which={1} />;
        break;
      case "customs":
        body = <CustomsPage ctx={c} />;
        break;
      case "contact":
        body = <ContactPage ctx={c} />;
        break;
    }
    return (
      <section
        className={`pp-page pp-page-${key}`}
        aria-label={pg.n ? `Page ${pg.n}: ${pg.label}` : `${pg.label} of the passport`}
        style={key === "cover" ? undefined : { backgroundImage: `${PATTERNS.wavePink}, var(--pp-paper)` }}
      >
        {body}
      </section>
    );
  };

  const blank = <section className="pp-page pp-page-blank" aria-hidden="true" style={{ backgroundImage: `${PATTERNS.wavePink}, var(--pp-paper)` }} />;

  // Layers: the pages lying flat on either side, and (during a turn) the
  // leaf that rotates around the spine with the old page on its front and
  // the new one on its back.
  let staticL: React.ReactNode = null;
  let staticR: React.ReactNode = null;
  let leaf: React.ReactNode = null;
  const onLeafEnd = (e: React.AnimationEvent) => {
    if (e.target === e.currentTarget) setFlip(null);
  };
  if (narrow) {
    if (flip) {
      const fwd = flip.to > flip.from;
      staticR = renderPage(PAGES[fwd ? flip.to : flip.from].key, "s");
      leaf = (
        <div className={`pp-leaf ${fwd ? "pp-leaf-mfwd" : "pp-leaf-mback"}`} onAnimationEnd={onLeafEnd} inert>
          <div className="pp-face">
            {renderPage(PAGES[fwd ? flip.from : flip.to].key, "lf")}
            <div className="pp-shade" />
          </div>
          <div className="pp-face pp-face-back">{blank}</div>
        </div>
      );
    } else {
      staticR = renderPage(PAGES[view].key, "s");
    }
  } else if (flip) {
    const [fl, fr] = SPREADS[flip.from];
    const [tl, tr] = SPREADS[flip.to];
    const fwd = flip.to > flip.from;
    staticL = renderPage(fwd ? fl : tl, "sl");
    staticR = renderPage(fwd ? tr : fr, "sr");
    leaf = (
      <div className={`pp-leaf ${fwd ? "pp-leaf-fwd" : "pp-leaf-back"}`} onAnimationEnd={onLeafEnd} inert>
        <div className="pp-face">
          {renderPage(fwd ? fr : fl, "lf")}
          <div className="pp-shade" />
        </div>
        <div className="pp-face pp-face-back">
          {renderPage(fwd ? tl : tr, "lb")}
          <div className="pp-shade" />
        </div>
      </div>
    );
  } else {
    staticL = renderPage(SPREADS[view][0], "sl");
    staticR = renderPage(SPREADS[view][1], "sr");
  }

  const target = flip ? flip.to : view;
  const closed = !narrow && target === 0;
  const stampOnLeft = openStamp ? STAMP_PAGES[0].some((s) => s.event.title === openStamp) : false;
  const label = narrow ? PAGES[view].label : TABS[view].label;
  const pageNo = narrow ? PAGES[view].n : undefined;

  return (
    <div className="pp-root font-mono">
      <h1 className="sr-only">
        About {PERSON.name}, {PERSON.title}
      </h1>
      <svg width="0" height="0" className="pp-defs" aria-hidden="true">
        <defs>
          <linearGradient id="pp-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff3c9" />
            <stop offset=".45" stopColor="#ffd7a3" />
            <stop offset=".7" stopColor="#c98f4e" />
            <stop offset="1" stopColor="#ffe6b0" />
          </linearGradient>
        </defs>
      </svg>
      <div
        className="pp-stage"
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current == null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (Math.abs(dx) > 60) goView(view + (dx < 0 ? 1 : -1));
        }}
      >
        <button type="button" className="pp-arrow pp-arrow-prev" onClick={() => goView(view - 1)} disabled={view === 0} aria-label="Previous page">
          ‹
        </button>

        <div
          className={`pp-book${closed ? " is-closed" : ""}${narrow ? " is-narrow" : ""}${flip ? " is-turning" : ""}`}
          role="region"
          aria-roledescription="passport"
          aria-label={`Passport of ${PERSON.name}`}
          style={{ "--pp-depth": target / (count - 1) } as React.CSSProperties}
        >
          <div className="pp-edges" aria-hidden="true" />
          {!narrow && <div className="pp-slot pp-slot-l">{staticL}</div>}
          <div className="pp-slot pp-slot-r">{staticR}</div>
          {leaf}
          {!narrow && !closed && <div className="pp-spine" aria-hidden="true" />}
          {openStamp && !flip && (
            <div className={`pp-slip-wrap ${narrow ? "pp-slip-m" : stampOnLeft ? "pp-slip-r" : "pp-slip-l"}`}>
              <EntrySlip title={openStamp} onClose={() => setOpenStamp(null)} />
            </div>
          )}
          {!narrow && (
            <nav className="pp-tabs" aria-label="Passport sections">
              {TABS.map((t, i) => (
                <button
                  key={t.label}
                  type="button"
                  className={`pp-tab${i === target ? " is-on" : ""}`}
                  style={{ "--tab": t.color } as React.CSSProperties}
                  onClick={() => goView(i)}
                  aria-current={i === target ? "page" : undefined}
                >
                  <span>{t.label}</span>
                </button>
              ))}
            </nav>
          )}
        </div>

        <button type="button" className="pp-arrow pp-arrow-next" onClick={() => goView(view + 1)} disabled={view === count - 1} aria-label="Next page">
          ›
        </button>
      </div>

      <div className="pp-controls">
        <button type="button" className="pp-home" onClick={onClose}>
          ← Home
        </button>
        <span className="pp-ctl-group">
          <button type="button" className="pp-ctl" onClick={() => goView(view - 1)} disabled={view === 0} aria-label="Previous page">
            ‹
          </button>
          <span className="pp-where">
            {pageNo ? <b>p.{String(pageNo).padStart(2, "0")}</b> : null} {label}
            <span className="pp-of">
              {" "}
              · {view + 1}/{count}
            </span>
          </span>
          <button type="button" className="pp-ctl" onClick={() => goView(view + 1)} disabled={view === count - 1} aria-label="Next page">
            ›
          </button>
        </span>
        <span className="pp-keys" aria-hidden="true">
          ← → keys turn pages
        </span>
      </div>
      <div className="sr-only" aria-live="polite">
        {announce}
      </div>
    </div>
  );
};
