// Clippo's understanding: intent classification by example utterances
// (./intents.ts) plus dictionary/fuzzy slot extraction. No generative model.
//
//   message ─▶ normalize ─▶ entities (language/tech, category, project,
//              publication, year, theme, page) ─▶ intent:
//                1. high-precision rules (regex) from intents.ts
//                2. nearest examples: Model2Vec embeddings (when the 7.8 MB
//                   brain is loaded) blended with a lexical IDF-cosine score
//                   (typo-tolerant), or lexical alone (0 bytes)
//              The caller (brain.ts) then fills slots and handles follow-ups.
import { languagesOf, techOf, typeOf, yearOf, type Project } from "../projects/shared";
import { THEMES } from "../about/aboutData";
import { PUBLICATIONS, type Publication } from "../research/researchData";
import { PROJECTS } from "./context";
import { cosine, type Embedder } from "./embed";
import { INTENTS, RULES } from "./intents";

// ── text ────────────────────────────────────────────────────────────────────

export const normalize = (s: string) =>
  ` ${s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "")
    .replace(/[’`]/g, "'")
    .replace(/[^\p{L}\p{N}#+'\s.-]/gu, " ")
    .replace(/(\w)'(s|re|m|ll|ve|d|t)\b/g, "$1 $2")
    .replace(/'/g, " ")
    .replace(/\.(?=\s|$)/g, " ")
    .replace(/\s-+|-+\s/g, " ")
    .replace(/([a-z])\1{2,}/g, "$1")
    .replace(/\s+/g, " ")
    .trim()} `;

const STOP = new Set(
  "a an the is are was were be been am to of and or do does did can could would will shall should me my i it its that this these those so just really very you your u ur s re m ll ve d t".split(" "),
);
const KEEP_ING = new Set("evening morning nothing something anything everything thing string king ring sing bring spring ceiling building during".split(" "));
const stem = (w: string) =>
  w.length > 5 && w.endsWith("ing") && !KEEP_ING.has(w) ? w.slice(0, -3) : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
/** talking TO Clippo ("hey clippo", "thanks buddy") says nothing about the intent */
const VOCATIVE = new Set("clippo buddy dude mate man bro pal klammer".split(" "));
export const tokens = (norm: string) =>
  norm
    .trim()
    .split(" ")
    .filter((w) => w && !STOP.has(w) && !VOCATIVE.has(w))
    .map(stem);

export function lev(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

// ── entities ────────────────────────────────────────────────────────────────

export interface Tech {
  key: string;
  label: string;
  test: (p: Project) => boolean;
}
const hasTech = (t: string) => (p: Project) => techOf(p).some((x) => x.toLowerCase() === t.toLowerCase());
const hasLang = (l: string) => (p: Project) => languagesOf(p).includes(l);
export const TECHS: { re: RegExp; tech: Tech }[] = [
  { re: / (typescript|typescript|ts|tsx|type script|typscript|typescrip) /, tech: { key: "ts", label: "TypeScript", test: hasLang("TypeScript") } },
  { re: / (javascript|java script|js|node|nodejs|node js|javscript|javasript|ecmascript) /, tech: { key: "js", label: "JavaScript", test: hasLang("JavaScript") } },
  { re: / (laravel|larvel|laravle|larevel) /, tech: { key: "laravel", label: "Laravel", test: hasTech("Laravel") } },
  { re: / (livewire|live wire) /, tech: { key: "livewire", label: "Livewire", test: hasTech("Livewire") } },
  { re: / (php|php8|php 8) /, tech: { key: "php", label: "PHP", test: hasLang("PHP") } },
  { re: / (rust|rustlang|rust lang|rs) /, tech: { key: "rust", label: "Rust", test: hasLang("Rust") } },
  { re: / (wasm|webassembly|web assembly) /, tech: { key: "wasm", label: "WebAssembly", test: hasTech("WebAssembly") } },
  { re: / (python|py|python3) /, tech: { key: "python", label: "Python", test: hasLang("Python") } },
  { re: / (swift|swiftui) /, tech: { key: "swift", label: "Swift", test: hasLang("Swift") } },
  { re: / (c#|csharp|c sharp|unity) /, tech: { key: "csharp", label: "C#", test: hasLang("C#") } },
  { re: / (react|reactjs|react js) /, tech: { key: "react", label: "React", test: hasTech("React") } },
  { re: / (vue|vuejs|vue js) /, tech: { key: "vue", label: "Vue", test: hasTech("Vue") } },
  { re: / (wordpress|word press|wp|woocommerce) /, tech: { key: "wp", label: "WordPress", test: (p) => hasTech("WordPress")(p) || hasTech("WooCommerce")(p) } },
  { re: / (html|css|html css) /, tech: { key: "html", label: "HTML/CSS", test: hasLang("HTML/CSS") } },
  { re: / (machine learning|ml|ai stuff|neural|deep learning) /, tech: { key: "ml", label: "Machine Learning", test: hasTech("Machine Learning") } },
  { re: / (pest|pestphp) /, tech: { key: "pest", label: "Pest", test: hasTech("Pest") } },
  { re: / (golang|java|kotlin|ruby|rails|elixir|haskell|scala|perl|c\+\+|cpp|dart|flutter|zig|lua|cobol|fortran|svelte|angular) /, tech: { key: "none", label: "", test: () => false } },
];
// label for the "none" entries is the matched word
export function findTech(q: string): Tech | null {
  for (const { re, tech } of TECHS) {
    const m = q.match(re);
    if (m) return tech.key === "none" ? { ...tech, label: m[1].replace(/^./, (c) => c.toUpperCase()) } : tech;
  }
  return null;
}

export const CATEGORIES: { re: RegExp; type: string; plural: string }[] = [
  { re: / (librar(y|ie|ies)|libs?|packages?|pkgs?|composer packages?|npm packages?|sdks?) /, type: "Library", plural: "libraries" },
  { re: / (tools?|clis?|command line tools?|utilities|utility) /, type: "Tool", plural: "tools" },
  { re: / (apps?|applications?|mobile apps?|ios apps?|mac apps?|desktop apps?) /, type: "App", plural: "apps" },
  { re: / (experiments?|toys?|prototypes?|side projects?) /, type: "Experiment", plural: "experiments" },
  { re: / (plugins?|extensions?|addons?|add ons?) /, type: "Plugin", plural: "plugins" },
  { re: / (self host(ed|able)?|selfhost(ed|able)?|self-host(ed|able)?|homelab) /, type: "Self Hostable", plural: "self-hostable things" },
];
export function findCategory(q: string) {
  return CATEGORIES.find((c) => c.re.test(q)) ?? null;
}

export const THEME_KEYS: { re: RegExp; i: number }[] = [
  { re: / (coding agents?|ai agents?|agents?|claude|cursor|copilot|mcp) /, i: 0 },
  { re: / (data extraction|extraction|structured data|extract data|parsing documents?|document parsing) /, i: 1 },
  { re: / (home automation|smart home|hardware|iot|raspberry|arduino|gpio|433|leds?|homebridge|homekit) /, i: 4 },
  { re: / (robots?|robotic|games?|gaming|card games?) /, i: 5 },
  { re: / (music|ukulele|dj|songs?|guitar|serato|playlist|spotify) /, i: 6 },
  { re: / (mac|macos|osx|ios|iphone|ipad|apple) /, i: 7 },
];
export function findTheme(q: string) {
  const t = THEME_KEYS.find((k) => k.re.test(q));
  return t ? { i: t.i, theme: THEMES[t.i] } : null;
}

const squashName = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{Mn}/gu, "").replace(/[^a-z0-9]/g, "");
const PROJECT_KEYS = PROJECTS.map((p) => ({ p, key: squashName(p.name), words: squashName(p.name).length }))
  .filter((x) => x.key.length >= 3)
  .sort((a, b) => b.key.length - a.key.length);
/** extra names people use */
const ALIASES: Record<string, string> = {
  "data wizard": "Data-Wizard.ai",
  datawizard: "Data-Wizard.ai",
  "beer robot": "beer-robot",
  "the robot": "beer-robot",
  "dino ml": "chrome-dino-machine-learning",
  "chrome dino": "chrome-dino-machine-learning",
  "dino game": "chrome-dino-machine-learning",
  pip: "BetterPiP",
  "picture in picture": "BetterPiP",
  introspect: "Laravel Introspect",
  "job progress": "Laravel Job Progress",
  "codebase mcp": "Laravel Codebase MCP",
  tenants: "Laravel Tenants",
  "rust wasm": "laravel-rust-wasm",
  "laravel wasm": "laravel-rust-wasm",
  cabinet: "Cabinet for Laravel",
  "pest reports": "HTML Reports for Pest",
  "youtube dl": "youtube-dl UI",
  "ukulele tabs": "my-ukulele-tabs",
  claw: "claw.events",
  "research actor": "research.actor",
  handbuch: "handbuch.cloud",
  "optimistic ui": "Livewire Optimistic UI",
  "translations": "AI Translations for Laravel",
  "16 bit vm": "16bitvm",
  "the vm": "16bitvm",
  "the card game": "shithead",
  dino: "chrome-dino-machine-learning",
};
const COMMON = new Set(["mixer", "cobalt", "alpaca", "domos", "tailpipe", "bildschirm", "gesetz", "dialekt"]);

/** A project named in the message, typo-tolerant (edit distance 1–2 on longer names) */
export function findProject(q: string): Project | null {
  for (const [alias, name] of Object.entries(ALIASES))
    if (q.includes(` ${alias} `)) return PROJECTS.find((p) => p.name === name) ?? null;
  const words = q.trim().split(" ");
  const grams: string[] = [];
  for (let n = 1; n <= 4; n++) for (let i = 0; i + n <= words.length; i++) grams.push(squashName(words.slice(i, i + n).join("")));
  for (const { p, key } of PROJECT_KEYS) if (grams.includes(key)) return p;
  // typos, only for distinctive names (≥ 6 letters), and never for plain words
  for (const { p, key } of PROJECT_KEYS) {
    if (key.length < 6 || COMMON.has(key)) continue;
    const max = key.length >= 10 ? 2 : 1;
    for (const g of grams) if (Math.abs(g.length - key.length) <= max && lev(g, key, max) <= max) return p;
  }
  return null;
}

const pubShort = (a: Publication) => a.short.replace(/\s*\(.*\)$/, "");
const PUB_KEYS: { a: Publication; keys: string[] }[] = PUBLICATIONS.map((a) => ({
  a,
  keys: [normalize(pubShort(a)).trim(), a.slug.replace(/-/g, " "), ...(a.slug === "dead-code-coding-agents" ? ["dead code"] : []), ...(a.slug === "remote-labor-index-critique" ? ["remote labor index", "rli"] : []), ...(a.slug === "introducing-claw-events" ? ["pub sub", "pubsub", "agent coordination"] : [])],
}));
export function findPub(q: string): Publication | null {
  for (const { a, keys } of PUB_KEYS) if (keys.some((k) => k.length > 3 && q.includes(` ${k} `))) return a;
  return null;
}

export function findYear(q: string): number | null {
  const now = new Date().getFullYear();
  const m = q.match(/ (19[89]\d|20[0-3]\d) /);
  if (m) return Number(m[1]);
  if (/ last year /.test(q)) return now - 1;
  if (/ this year /.test(q)) return now;
  return null;
}

export type PageKey = "about" | "projects" | "research" | "contact" | "home";
export function findPage(q: string): PageKey | null {
  if (/ (about( me| page)?|about lukas page) /.test(q)) return "about";
  if (/ (projects?( page)?|portfolio) /.test(q)) return "projects";
  if (/ (research( page)?|publications page|library) /.test(q)) return "research";
  if (/ (contact( page)?|mail page) /.test(q)) return "contact";
  if (/ (home( page)?|start( page)?|main page|homepage|landing( page)?) /.test(q)) return "home";
  return null;
}

export interface Entities {
  /** the project's full name is in the message (not just a typo match) */
  projectExact?: boolean;
  tech: Tech | null;
  cat: ReturnType<typeof findCategory>;
  project: Project | null;
  pub: Publication | null;
  year: number | null;
  theme: ReturnType<typeof findTheme>;
}
export function entities(q: string): Entities {
  const project = findProject(q);
  // "Laravel Tenants" names a project, not the Laravel tech
  const rest = project ? q.replace(new RegExp(` ${project.name.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ")} `), " ") : q;
  return {
    projectExact: !!project && q.includes(normalize(project.name)),
    tech: findTech(rest),
    cat: findCategory(rest),
    project,
    pub: findPub(q),
    year: findYear(q),
    theme: findTheme(rest),
  };
}

// ── classifier ──────────────────────────────────────────────────────────────

interface Ex {
  intent: string;
  toks: string[];
  v?: Float32Array;
}
let EXAMPLES: Ex[] | null = null;
let IDF: Map<string, number> | null = null;
let VOCAB: string[] = [];

function lexIndex() {
  if (EXAMPLES) return EXAMPLES;
  EXAMPLES = [];
  for (const def of INTENTS) for (const e of def.ex) EXAMPLES.push({ intent: def.id, toks: [...new Set(tokens(normalize(e)))] });
  const df = new Map<string, number>();
  for (const e of EXAMPLES) for (const t of e.toks) df.set(t, (df.get(t) ?? 0) + 1);
  IDF = new Map([...df].map(([t, n]) => [t, Math.log(1 + EXAMPLES!.length / n)]));
  VOCAB = [...df.keys()].filter((t) => t.length >= 4);
  return EXAMPLES;
}

/** map unknown query words to a known word one typo away ("jokee" → "joke") */
function fixTypos(toks: string[]) {
  return toks.map((t) => {
    if (IDF!.has(t) || t.length < 5) return t;
    const max = t.length >= 8 ? 2 : 1;
    let best = t;
    let bestD = max + 1;
    for (const v of VOCAB) {
      // same first letter; short words also need the same last letter ("bread" is not "break")
      if (v[0] !== t[0] || (t.length < 6 && v[v.length - 1] !== t[t.length - 1])) continue;
      const d = lev(t, v, max);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return bestD <= max ? best : t;
  });
}

let embFor: Embedder | null = null;
function embIndex(e: Embedder) {
  const ex = lexIndex();
  if (embFor !== e) {
    for (const x of ex) x.v = undefined;
    embFor = e;
  }
  if (!ex[0]?.v) {
    let i = 0;
    for (const def of INTENTS) for (const s of def.ex) ex[i++].v = e.embed(forEmbedding(s));
  }
  return ex;
}

/** "Lukas" is in half of all questions; for the vectors he's just "he" */
const forEmbedding = (s: string) => s.replace(/\b(clippo|buddy|dude|mate|bro)\b/gi, " ").replace(/\b(lukas mateffy|lukas|mateffy|l\u00e1t\u00e9ffy|m\u00e1t\u00e9ffy)\b/gi, "he");

export const knownWord = (t: string) => (lexIndex(), IDF!.has(t));

export interface Scored {
  intent: string;
  score: number;
}

/** Score every intent by its nearest examples */
export function rank(raw: string, norm: string, e: Embedder | null): Scored[] {
  const ex = lexIndex();
  const qt = [...new Set(fixTypos(tokens(norm)))];
  // words we've never seen weigh a lot: they mean the question is about something else
  const qw = qt.reduce((s, t) => s + (IDF!.get(t) ?? 4) ** 2, 0) || 1;
  const qv = e ? e.embed(forEmbedding(raw)) : null;
  if (e) embIndex(e);
  const best = new Map<string, number>();
  for (const x of ex) {
    let inter = 0;
    let xw = 0;
    for (const t of x.toks) {
      const w = (IDF!.get(t) ?? 1) ** 2;
      xw += w;
      if (qt.includes(t)) inter += w;
    }
    // matching only a small part of the question (just "what") is weak evidence
    const lex = (inter / Math.sqrt(qw * (xw || 1))) * (inter / qw < 0.25 ? 0.6 : 1);
    const s = qv && x.v ? 0.65 * cosine(qv, x.v) + 0.35 * lex : lex;
    if (s > (best.get(x.intent) ?? -1)) best.set(x.intent, s);
  }
  return [...best].map(([intent, score]) => ({ intent, score })).sort((a, b) => b.score - a.score);
}

/** Thresholds: lexical-only scores run lower than blended ones */
export const MIN_SCORE = { lex: 0.47, emb: 0.56 };

export function rule(norm: string): string | null {
  for (const [re, intent] of RULES) if (re.test(norm)) return intent;
  return null;
}

export { typeOf, yearOf, pubShort };
