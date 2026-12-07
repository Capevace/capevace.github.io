// Shared building blocks for the /projects page variants (editorial, rack,
// vhs, os): the data model, classification, URL-synced filters, and the
// project visual (a real screenshot, or generated synthwave cover art).
import React, { useEffect, useId, useMemo, useState } from "react";

export interface Project {
  name: string;
  githubUrl?: string | null;
  publicUrl?: string | null;
  date: string;
  technology?: string | null;
  /** One or two sentences, sourced from the repo itself */
  description?: string | null;
  type?: string | null;
  stars?: number | null;
  /** Position in the featured section (1 = first) */
  featured?: number;
  /** Quick-start command shown for featured projects */
  install?: string;
  /** Short usage snippet shown under the install command */
  snippet?: string;
  snippetLang?: string;
  /** Demo video shown in the featured window instead of the install/usage block */
  video?: { src: string; poster: string; label: string };
  links?: { label: string; url: string }[];
  /** Optional image paths (e.g. "/projects/struktur.webp" in public/) */
  icon?: string;
  screenshot?: string;
}

// ── Classification ──────────────────────────────────────────────────────────

const LANGUAGE_OF: Record<string, string> = {
  PHP: "PHP",
  Laravel: "PHP",
  Livewire: "PHP",
  Pest: "PHP",
  WordPress: "PHP",
  WooCommerce: "PHP",
  TypeScript: "TypeScript",
  React: "TypeScript",
  JavaScript: "JavaScript",
  Vue: "JavaScript",
  Puppeteer: "JavaScript",
  WebSockets: "JavaScript",
  Rust: "Rust",
  WebAssembly: "Rust",
  Swift: "Swift",
  Python: "Python",
  "C#": "C#",
  HTML: "HTML/CSS",
  CSS: "HTML/CSS",
};

export const techOf = (p: Project) =>
  (p.technology ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

export const languagesOf = (p: Project) => {
  const langs = new Set<string>();
  for (const t of techOf(p)) if (LANGUAGE_OF[t]) langs.add(LANGUAGE_OF[t]);
  return [...langs];
};

/** Primary language (first one listed) */
export const languageOf = (p: Project) => languagesOf(p)[0] ?? "Other";

export const typeOf = (p: Project) => {
  const t = p.type ?? "Other";
  return /plugin/i.test(t) ? "Plugin" : t;
};

export const yearOf = (p: Project) => parseInt(p.date.split("-")[0], 10);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const monthOf = (p: Project) => MONTHS[parseInt(p.date.split("-")[1] ?? "", 10) - 1] ?? "";

export const hostOf = (url: string) => {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** Site, GitHub and extra links in display order */
export const linksOf = (p: Project) =>
  [
    p.publicUrl && { label: hostOf(p.publicUrl), url: p.publicUrl, kind: "site" as const },
    p.githubUrl && { label: "GitHub", url: p.githubUrl, kind: "github" as const },
    ...(p.links ?? []).map((l) => ({ ...l, kind: "extra" as const })),
  ].filter(Boolean) as { label: string; url: string; kind: "site" | "github" | "extra" }[];

export const slugOf = (p: Project) => p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Stable pseudo-random number in [0,1) per project + salt */
export const hash = (s: string, salt = 0) => {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 100000) / 100000;
};

export const copyText = (text: string) => navigator.clipboard?.writeText(text);

// ── Data hooks ──────────────────────────────────────────────────────────────

export type Filters = { q: string; type: string | null; lang: string | null; year: number | null };
export const EMPTY_FILTERS: Filters = { q: "", type: null, lang: null, year: null };

/** The projects the site lists (dated, described), newest first */
export const listedProjects = (projects: Project[]) =>
  projects.filter((p) => p.name && p.description && p.date && p.date !== "now").sort((a, b) => b.date.localeCompare(a.date));

/** Featured projects in their featured order */
export const featuredProjects = (all: Project[]) => all.filter((p) => p.featured).sort((a, b) => a.featured! - b.featured!);

/** Type / language / year facets with counts (types and languages by count, years newest first) */
export function projectFacets(all: Project[]) {
  const count = <K,>(m: Map<K, number>, k: K) => m.set(k, (m.get(k) ?? 0) + 1);
  const types = new Map<string, number>();
  const langs = new Map<string, number>();
  const years = new Map<number, number>();
  for (const p of all) {
    count(types, typeOf(p));
    languagesOf(p).forEach((l) => count(langs, l));
    count(years, yearOf(p));
  }
  const byCount = <K,>(m: Map<K, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]);
  return {
    types: byCount(types),
    langs: byCount(langs),
    years: [...years.entries()].sort((a, b) => b[0] - a[0]),
  };
}

export function useProjectData(projects: Project[]) {
  const all = useMemo(() => listedProjects(projects), [projects]);
  const featured = useMemo(() => featuredProjects(all), [all]);
  const facets = useMemo(() => projectFacets(all), [all]);
  return { all, featured, facets };
}

/**
 * Filters synced to the URL (?type=Library&lang=PHP&year=2025&q=…). Read after
 * mount so the prerendered HTML and hydration always show the full list.
 * Other params (like ?v=) are preserved.
 */
export function useProjectFilters(all: Project[], isVisible: boolean) {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);

  useEffect(() => {
    if (!isVisible) return;
    const s = new URLSearchParams(window.location.search);
    const year = parseInt(s.get("year") ?? "", 10);
    setFilters({ q: s.get("q") ?? "", type: s.get("type"), lang: s.get("lang"), year: year || null });
  }, [isVisible]);

  const update = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    const s = new URLSearchParams(window.location.search);
    for (const k of ["q", "type", "lang", "year"] as const) {
      const v = next[k];
      if (v) s.set(k, String(v));
      else s.delete(k);
    }
    const qs = s.toString();
    window.history.replaceState(window.history.state, "", window.location.pathname + (qs ? `?${qs}` : ""));
  };

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return all
      .filter((p) => !filters.type || typeOf(p) === filters.type)
      .filter((p) => !filters.lang || languagesOf(p).includes(filters.lang))
      .filter((p) => !filters.year || yearOf(p) === filters.year)
      .filter((p) => !q || [p.name, p.description, p.technology, p.type].some((s) => s?.toLowerCase().includes(q)));
  }, [all, filters]);

  const grouped = useMemo(() => {
    const m = new Map<number, Project[]>();
    for (const p of filtered) {
      const y = yearOf(p);
      if (!m.has(y)) m.set(y, []);
      m.get(y)!.push(p);
    }
    return [...m.entries()];
  }, [filtered]);

  const isFiltered = !!(filters.q || filters.type || filters.lang || filters.year);
  const reset = () => update(EMPTY_FILTERS);

  return { filters, update, reset, filtered, grouped, isFiltered };
}

export type ProjectData = ReturnType<typeof useProjectData>;
export type ProjectFilterState = ReturnType<typeof useProjectFilters>;

/** Props every variant receives */
export interface VariantProps {
  data: ProjectData;
  filter: ProjectFilterState;
  onClose: () => void;
}

// ── Generated cover art ─────────────────────────────────────────────────────

// Palettes in the scene's synthwave family; picked per project by hash
const PALETTES = [
  { sky: ["#2b1055", "#d4418e", "#ffaf7b"], sun: ["#fffaaa", "#f0486c"], ground: "#1e1433", grid: "#ff7ae0", hills: ["#3a212d", "#6e4555"] },
  { sky: ["#0b1d3a", "#1f6f8b", "#99f2c8"], sun: ["#fdfcdc", "#ff6f91"], ground: "#08132a", grid: "#4ef0ff", hills: ["#10284a", "#1d4e6e"] },
  { sky: ["#d98e58", "#f2c98a", "#ffaf7b"], sun: ["#fffaaa", "#f0486c"], ground: "#1e1433", grid: "#ff7ae0", hills: ["#3a212d", "#6e4555"] },
  { sky: ["#120024", "#5b0e91", "#ff4ecd"], sun: ["#ffe066", "#ff2079"], ground: "#0d001a", grid: "#00e5ff", hills: ["#2a0845", "#45126b"] },
  { sky: ["#1a0b2e", "#ff6b35", "#ffd23f"], sun: ["#fff5cc", "#ff3864"], ground: "#170a26", grid: "#ffd23f", hills: ["#2d1846", "#4b2a5e"] },
];

/**
 * Deterministic synthwave cover for projects without a screenshot: sky
 * gradient, striped sun, mountain ridges, perspective grid and a few stars,
 * all seeded by the project name. Pure static SVG (no filters, no animation).
 */
export const CoverArt: React.FC<{
  project: Project;
  className?: string;
  /** viewBox aspect: width / height */
  aspect?: number;
  /** Show the project name on the art */
  title?: boolean;
}> = ({ project, className, aspect = 16 / 10, title = false }) => {
  const id = useId().replace(/:/g, "");
  const seed = project.name;
  const pal = PALETTES[Math.floor(hash(seed, 1) * PALETTES.length)];
  const W = 400;
  const H = Math.round(W / aspect);
  const horizon = H * (0.6 + hash(seed, 2) * 0.08);
  const sunR = H * (0.26 + hash(seed, 3) * 0.1);
  const sunX = W * (0.35 + hash(seed, 4) * 0.3);
  const sunY = horizon - sunR * 0.55;
  const motif = Math.floor(hash(seed, 5) * 4); // palms | pyramid | city | planet

  const ridge = (salt: number, height: number, jag: number) => {
    const pts: string[] = [`0,${horizon}`];
    const n = 7 + Math.floor(hash(seed, salt) * 5);
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * W;
      const y = horizon - height * (0.25 + hash(seed, salt + i * 7) * jag);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    pts.push(`${W},${horizon}`);
    return pts.join(" ");
  };

  const vLines = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16;
    return { x1: W * (0.5 + (t - 0.5) * 0.9), x2: W * (0.5 + (t - 0.5) * 6) };
  });
  const hLines = Array.from({ length: 7 }, (_, i) => horizon + (H - horizon) * Math.pow((i + 1) / 7, 2.1));
  const stars = Array.from({ length: 14 }, (_, i) => ({
    x: hash(seed, 100 + i) * W,
    y: hash(seed, 200 + i) * horizon * 0.55,
    r: 0.5 + hash(seed, 300 + i) * 1.1,
  }));
  const stripes = Array.from({ length: 6 }, (_, i) => i);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={className}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`${project.name} cover art`}
    >
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.sky[0]} />
          <stop offset="60%" stopColor={pal.sky[1]} />
          <stop offset="100%" stopColor={pal.sky[2]} />
        </linearGradient>
        <linearGradient id={`${id}sun`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.sun[0]} />
          <stop offset="100%" stopColor={pal.sun[1]} />
        </linearGradient>
        <radialGradient id={`${id}glow`}>
          <stop offset="55%" stopColor={pal.sun[1]} stopOpacity="0.45" />
          <stop offset="100%" stopColor={pal.sun[1]} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}sunclip`}>
          <rect x="0" y="0" width={W} height={horizon} />
        </clipPath>
        <clipPath id={`${id}ground`}>
          <rect x="0" y={horizon} width={W} height={H - horizon} />
        </clipPath>
      </defs>

      <rect width={W} height={H} fill={`url(#${id}sky)`} />
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={0.7} />
      ))}

      <g clipPath={`url(#${id}sunclip)`}>
        <circle cx={sunX} cy={sunY} r={sunR * 1.6} fill={`url(#${id}glow)`} />
        <circle cx={sunX} cy={sunY} r={sunR} fill={`url(#${id}sun)`} />
        {/* sun stripes, thicker toward the horizon */}
        {stripes.map((i) => {
          const y = sunY + sunR * (0.08 + i * 0.15);
          return <rect key={i} x={sunX - sunR} y={y} width={sunR * 2} height={1.5 + i * 1.6} fill={pal.sky[2]} />;
        })}
        {motif === 3 && (
          // ringed planet in the upper sky
          <g transform={`translate(${W - sunX * 0.7} ${horizon * 0.3}) rotate(-18)`}>
            <circle r={H * 0.07} fill={pal.hills[1]} />
            <ellipse rx={H * 0.13} ry={H * 0.025} fill="none" stroke={pal.sun[0]} strokeWidth="2" opacity="0.8" />
          </g>
        )}
      </g>

      <polygon points={ridge(10, H * 0.2, 0.9)} fill={pal.hills[1]} />
      <polygon points={ridge(40, H * 0.12, 0.8)} fill={pal.hills[0]} />

      {motif === 2 && (
        // city skyline on the horizon
        <g fill={pal.ground}>
          {Array.from({ length: 16 }, (_, i) => {
            const w = 8 + hash(seed, 400 + i) * 14;
            const h = 10 + hash(seed, 500 + i) * H * 0.22;
            const x = W * 0.05 + (i / 16) * W * 0.9;
            return <rect key={i} x={x} y={horizon - h} width={w} height={h} />;
          })}
        </g>
      )}
      {motif === 1 && (
        // wireframe pyramid
        <g fill="none" stroke={pal.grid} strokeWidth="1.2" opacity="0.9">
          {(() => {
            const px = W - sunX;
            const ph = H * 0.3;
            const pw = H * 0.26;
            return (
              <>
                <polygon points={`${px - pw},${horizon} ${px},${horizon - ph} ${px + pw},${horizon}`} fill={pal.ground} />
                <line x1={px} y1={horizon - ph} x2={px + pw * 0.25} y2={horizon} />
              </>
            );
          })()}
        </g>
      )}

      <rect x="0" y={horizon} width={W} height={H - horizon} fill={pal.ground} />
      <g clipPath={`url(#${id}ground)`} stroke={pal.grid} strokeWidth="1">
        {vLines.map((l, i) => (
          <line key={i} x1={l.x1} y1={horizon} x2={l.x2} y2={H} opacity="0.55" />
        ))}
        {hLines.map((y, i) => (
          <line key={i} x1="0" y1={y} x2={W} y2={y} opacity={0.25 + (i / hLines.length) * 0.5} />
        ))}
      </g>
      <line x1="0" y1={horizon} x2={W} y2={horizon} stroke={pal.grid} strokeWidth="1.5" opacity="0.9" />

      {motif === 0 &&
        // palm silhouettes at the edges (same shape as the home scene's palms)
        [
          { x: W * 0.07, s: H / 230, flip: false },
          { x: W * 0.93, s: H / 260, flip: true },
        ].map((t, i) => (
          <g key={i} transform={`translate(${t.x} ${horizon + 6}) scale(${t.flip ? -t.s : t.s} ${t.s})`} fill={pal.ground}>
            <path d="M0,0 Q-5,-60 -15,-120 L-10,-120 Q0,-60 5,0 Z" />
            <g transform="translate(-12,-120)">
              <path d="M0,0 Q-40,-20 -50,-50 Q-30,-30 0,-5 Z" />
              <path d="M0,0 Q-30,-40 -35,-70 Q-20,-45 0,-5 Z" />
              <path d="M0,0 Q0,-50 5,-80 Q5,-50 0,-5 Z" />
              <path d="M0,0 Q30,-40 45,-65 Q25,-45 0,-5 Z" />
              <path d="M0,0 Q45,-20 55,-45 Q35,-30 0,-5 Z" />
            </g>
          </g>
        ))}

      {title && (
        <text
          x={W / 2}
          y={horizon - sunR * 1.25 > 40 ? horizon - sunR * 1.25 : 44}
          textAnchor="middle"
          fontFamily="Lazer84, sans-serif"
          fontSize={Math.min(46, (W * 1.5) / Math.max(6, project.name.length))}
          fill="#ffd7a3"
          stroke={pal.sky[0]}
          strokeWidth="3"
          paintOrder="stroke"
          transform={`rotate(-5 ${W / 2} ${horizon * 0.4})`}
        >
          {project.name}
        </text>
      )}
    </svg>
  );
};

/** Screenshot if the project has one, otherwise generated cover art */
export const ProjectVisual: React.FC<{
  project: Project;
  className?: string;
  aspect?: number;
  title?: boolean;
}> = ({ project, className = "", aspect, title }) =>
  project.screenshot ? (
    <img
      src={project.screenshot}
      alt={`${project.name} website`}
      loading="lazy"
      className={`object-cover object-top ${className}`}
    />
  ) : (
    <CoverArt project={project} className={className} aspect={aspect} title={title} />
  );
