// Clippo's "fake brain": understands a message (nlu.ts: rules, entities,
// nearest examples), keeps the conversation state in the chat history (each
// answer carries a Ref: last intent, slots, the list it showed, a running
// game), resolves follow-ups ("what about rust?", "the second one", "more",
// "link?"), and answers with hand-written lines (replies.ts). Nothing is
// generated, so nothing is made up.
import { PUBLICATIONS, pubUrl } from "../research/researchData";
import { slugOf, type Project } from "../projects/shared";
import { PROJECTS, type WinSnap } from "./context";
import type { Embedder } from "./embed";
import { entities, knownWord, findCategory, findPage, findProject, findPub, findTech, findTheme, findYear, MIN_SCORE, normalize, rank, rule, tokens, type Entities } from "./nlu";
import {
  DE,
  describeProject,
  describePub,
  listOut,
  NAME,
  navOut,
  pick,
  projectDetail,
  projectMore,
  projectsByCategory,
  projectsByTech,
  projectsByTheme,
  projectsByYear,
  pubMore,
  REPLIES,
  type BrainMode,
  type Ctx,
  type Out,
  type Ref,
  type Turn,
} from "./replies";
import type { PageId } from "../os/wm";

export { NAME, type BrainMode, type Turn, type Ref };

export interface Reply extends Out {
  intent: string;
  via: "shape" | "game" | "math" | "rule" | "ellipsis" | "entity" | "examples" | "followup" | "fallback";
  score?: number;
}

/** intents that need or carry project/publication slots */
const FAMILY = new Set([
  "projects_by_tech", "projects_by_category", "projects_by_year", "projects_by_theme", "project_info", "project_link", "project_open",
  "project_when", "project_tech", "project_stars", "project_install", "pub_info", "featured", "newest", "oldest", "starred", "stack",
  "stats", "research_list", "best_project", "more", "tell_more", "ordinal", "which_best",
]);
const PROJECT_SUB = ["project_link", "project_when", "project_tech", "project_stars", "project_install", "project_open"];

const lastRef = (history: Turn[]): Ref | undefined => {
  for (let i = history.length - 1; i >= 0; i--) if (history[i].role === "assistant") return history[i].ref;
  return undefined;
};

// ── special inputs ──────────────────────────────────────────────────────────

const GERMAN = new Set("ich du bist nicht warum wieso kannst hast danke bitte hallo moin tschuss servus wie geht mir dich mich dir ist und ein eine kein nein gibt uber schon rauchen zigarette weisst sag mal hier jetzt wer wo welche machst bin was der das".split(" "));
const GERMAN_STRONG = new Set("ich du bist nicht warum wieso kannst hast danke bitte hallo moin tschuss servus geht dich mich dir kein gibt uber weisst machst".split(" "));
function isGerman(q: string) {
  const w = q.trim().split(" ");
  const hits = w.filter((x) => GERMAN.has(x)).length;
  const strong = w.some((x) => GERMAN_STRONG.has(x));
  return strong && (hits >= 2 || (w.length <= 2 && hits >= 1));
}
const OTHER = new Set("que como estas esta por favor gracias hablas pourquoi vous suis quoi qui parlez ca perche sono sei grazie obrigado voce".split(" "));
function isOtherLanguage(raw: string, q: string) {
  if (/[\p{Script=Cyrillic}\p{Script=Han}\p{Script=Arabic}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Greek}\p{Script=Hebrew}\p{Script=Devanagari}\p{Script=Thai}]/u.test(raw)) return true;
  return q.trim().split(" ").filter((x) => OTHER.has(x)).length >= 2;
}
const EMOJI_ONLY = /^(?=.*\p{Extended_Pictographic})[\p{Extended_Pictographic}\p{Emoji_Component}\s‍️]+$/u;
function isGibberish(q: string) {
  const words = q.trim().split(" ").filter(Boolean);
  if (!words.length) return false;
  const mash = (w: string) =>
    /[bcdfghjklmnpqrstvwxz]{5,}/.test(w) || /(asdf|qwer|wert|zxcv|hjkl|sdfg|uiop|yxcv)/.test(w) || /^(.)\1{3,}$/.test(w) || /^(..)\1{2,}$/.test(w);
  return words.filter(mash).length >= Math.ceil(words.length / 2);
}

/** Safe arithmetic: numbers, + - * / ^ % and parentheses (no eval) */
export function math(raw: string): number | null {
  const s = ` ${raw.toLowerCase()} `
    .replace(/(\d),(\d{3})/g, "$1$2")
    .replace(/ (times|multiplied by|mal) |×|(?<=\d)\s*x\s*(?=\d)/g, " * ")
    .replace(/ (plus) /g, " + ")
    .replace(/ (minus|weniger) /g, " - ")
    .replace(/ (divided by|geteilt durch) |÷/g, " / ")
    .replace(/ (to the power of|hoch) |\*\*/g, " ^ ")
    .replace(/ squared /g, " ^ 2 ");
  const m = s.match(/\(?\s*-?[\d.]+(?:\s*[-+*/^%]\s*\(?\s*-?[\d.]+\s*\)?)+/);
  if (!m) return null;
  const src = m[0].replace(/\s+/g, "");
  let i = 0;
  const peek = () => src[i];
  const num = (): number => {
    if (peek() === "(") {
      i++;
      const v = expr();
      if (peek() === ")") i++;
      return v;
    }
    if (peek() === "-") {
      i++;
      return -num();
    }
    const start = i;
    while (i < src.length && /[\d.]/.test(src[i])) i++;
    const v = parseFloat(src.slice(start, i));
    if (Number.isNaN(v)) throw new Error("nan");
    return v;
  };
  const pow = (): number => {
    const b = num();
    if (peek() === "^") {
      i++;
      return b ** pow();
    }
    return b;
  };
  const term = (): number => {
    let v = pow();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = src[i++];
      const r = pow();
      v = op === "*" ? v * r : op === "/" ? v / r : v % r;
    }
    return v;
  };
  const expr = (): number => {
    let v = term();
    while (peek() === "+" || peek() === "-") {
      const op = src[i++];
      const r = term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  };
  try {
    const v = expr();
    return i >= src.length - (src.endsWith(")") ? 1 : 0) ? v : null;
  } catch {
    return null;
  }
}

// ── follow-ups ──────────────────────────────────────────────────────────────

const ORD: Record<string, number> = {
  first: 1, "1st": 1, erste: 1, second: 2, "2nd": 2, two: 2, zweite: 2, third: 3, "3rd": 3, three: 3, dritte: 3,
  fourth: 4, "4th": 4, four: 4, fifth: 5, "5th": 5, five: 5, sixth: 6, "6th": 6, six: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10,
};
function ordinalOf(q: string, ref: Ref): number | null {
  if (/ (last|latter|letzte) /.test(q)) return Math.min(ref.list?.length ?? 0, ref.shown ?? ref.list?.length ?? 0);
  const m = q.match(/ (?:number |no |nr |# ?|#)(\d+) /) ?? q.match(/^ (\d+)(?:st|nd|rd|th)? (?:one )?$/);
  if (m) return Number(m[1]);
  for (const [w, n] of Object.entries(ORD)) if (q.includes(` ${w} `)) return n;
  if (/^ (the )?one $/.test(q)) return 1;
  return null;
}

const itemOut = (ref: Ref, id: string): Out => {
  if (ref.listKind === "pub") {
    const a = PUBLICATIONS.find((x) => x.slug === id)!;
    return { text: describePub(a), ref: { intent: "pub_info", pub: a.slug } };
  }
  const p = PROJECTS.find((x) => slugOf(x) === id)!;
  return { text: describeProject(p), ref: { intent: "project_info", project: slugOf(p) } };
};

function moreOfList(ref: Ref): Out | null {
  if (!ref.list) return null;
  if ((ref.shown ?? 0) >= ref.list.length) return { text: pick("list-done", ["That was all of them. I'm as relieved as you are.", "There are no more. I checked. Twice."]), ref };
  const items = ref.listKind === "pub" ? ref.list.map((s) => PUBLICATIONS.find((a) => a.slug === s)!) : ref.list.map((s) => PROJECTS.find((p) => slugOf(p) === s)!);
  return listOut(
    pick("list-more", ["Fine, more:", "You're relentless. More:", "*lights another one* Continuing:"]),
    items as Project[],
    ref.listKind ?? "project",
    ref.listLabel ?? "",
    { intent: ref.intent, tech: ref.tech, cat: ref.cat, year: ref.year, theme: ref.theme },
    ref.shown ?? 0,
  );
}

function followUp(intent: string, q: string, ref: Ref | undefined): Out | null {
  if (!ref) return null;
  const p = PROJECTS.find((x) => slugOf(x) === ref.project);
  const a = PUBLICATIONS.find((x) => x.slug === ref.pub);
  switch (intent) {
    case "more":
      return moreOfList(ref) ?? followUp("tell_more", q, ref);
    case "yes":
      return ref.list && (ref.shown ?? 0) < ref.list.length ? moreOfList(ref) : null;
    case "tell_more": {
      const d = ref.depth ?? 0;
      const who = [
        "He started out building websites and mobile apps, then libraries, SaaS apps and \"plenty of other experiments\". His words. I'm one of the experiments.",
        "School in Lübeck, Business Information Systems at Leuphana in Lüneburg, a thesis on LLM data extraction, CTO at immocore since 2022. Want his projects? Say \"projects\".",
      ];
      const t = p ? projectMore(p, d) : a ? pubMore(a, d) : ref.intent === "who" ? who[d] : null;
      if (t) return { text: t, ref: { ...ref, depth: d + 1 } };
      if (ref.list) return moreOfList(ref);
      if (p || a || ref.intent === "who") return { text: pick("nomore", ["That's all I've got. I'm a paperclip, not an encyclopedia.", "There is no more. There's never more. *exhales*"]), ref };
      return null;
    }
    case "ordinal": {
      if (!ref.list) return null;
      const n = ordinalOf(q, ref);
      if (!n) return null;
      const id = ref.list[n - 1];
      return id ? itemOut(ref, id) : { text: `There is no number ${n}. I counted. Twice. With my one free hand.`, ref };
    }
    case "which_best": {
      if (!ref.list) return null;
      if (ref.listKind === "pub") return itemOut(ref, ref.list[0]);
      const ps = ref.list.map((s) => PROJECTS.find((x) => slugOf(x) === s)!).filter(Boolean);
      const best = [...ps].sort((x, y) => (y.stars ?? 0) - (x.stars ?? 0) || (x.featured ?? 99) - (y.featured ?? 99))[0];
      const out = itemOut(ref, slugOf(best));
      return { ...out, text: `${pick("best-of", ["If I had to pick, and apparently I do:", "By stars, which is the only metric I trust:"])} ${out.text}` };
    }
    case "github":
    case "email":
      return p && intent === "github" ? projectDetail("project_link", p) : null;
    case "why":
      return p ? { text: `Why ${p.name}? ${p.description ?? "He didn't say."} That's the reason. Or the excuse.`, ref } : null;
    default:
      if (PROJECT_SUB.includes(intent)) {
        if (p) return projectDetail(intent, p);
        if (a && (intent === "project_link" || intent === "project_open")) return { text: `${pubUrl(a)}. Bring snacks.`, ref };
        if (a && intent === "project_when") return { text: `${a.date}. ${pick("when", ["Time flies.", "A simpler time."])}`, ref };
      }
      return null;
  }
}

// ── "what about X" ──

const TECH_WORDS = / (typescript|type script|typscript|typescrip|ts|tsx|javascript|java script|js|node|nodejs|javscript|laravel|larvel|livewire|php|rust|rustlang|rs|wasm|webassembly|web assembly|python|py|swift|swiftui|c#|csharp|c sharp|react|reactjs|vue|vuejs|wordpress|wp|woocommerce|html|css|machine learning|ml|pest|golang|java|kotlin|ruby|rails|elixir|haskell|scala|perl|c\+\+|cpp|dart|flutter|zig|lua|cobol|fortran|svelte|angular) /g;
const CAT_WORDS = / (librar(y|ie|ies)|libs?|packages?|pkgs?|sdks?|tools?|clis?|utilities|utility|apps?|applications?|experiments?|toys?|prototypes?|plugins?|extensions?|addons?|self host(ed|able)?|selfhost(ed|able)?|homelab|mobile|ios|mac|desktop|command line|composer|npm) /g;

const ELLIPSIS =
  /^ (?:(?:and|so|also|ok|okay|but|hmm|well|or) )?(?:(?:what|how) about|und was ist mit|was ist mit|and|or|also|only|just|und)? ?(?:the |in |with |using )?(.+?)(?: (?:ones?|projects?|stuff|things?|then|instead|too|please|apps?|bitte))? $/;

function elliptical(q: string, prev: Ref | undefined): { intent: string; ents: Partial<Entities> } | null {
  const m = q.match(ELLIPSIS);
  if (!m) return null;
  const rest = ` ${m[1].trim()} `;
  const FILL = / (the|a|an|ones?|projects?|stuff|things?|then|instead|too|please|bitte|anything|any|in|with|using|written|built|made|thing) /g;
  const leftover = (re: RegExp) => rest.replace(re, " ").replace(FILL, " ").replace(FILL, " ").trim();
  const explicit = /^ (?:(?:and|so|also|ok|okay|but|hmm|well|or) )?((what|how) about|und was ist mit|was ist mit|and|or|und) /.test(q);
  const words = rest.trim().split(" ").length;
  if (words > 4) return null;
  const proj = findProject(rest);
  const squash = (x: string) => x.replace(/[^a-z0-9]/g, "");
  const left = squash(leftover(/$^/));
  const projOnly = !!proj && left.length <= squash(proj.name.toLowerCase()).length + 2 && !!findProject(` ${leftover(/$^/)} `);
  if (proj && projOnly && (explicit || words <= 3)) {
    const sub = prev?.intent && PROJECT_SUB.includes(prev.intent) ? prev.intent : "project_info";
    return { intent: sub, ents: { project: proj } };
  }
  if (proj) return null;
  const pub = findPub(rest);
  if (pub && !/ (what|is|summari[sz]e|explain|tell|about) /.test(rest)) return { intent: "pub_info", ents: { pub } };
  const tech = findTech(rest);
  if (tech && (explicit || words <= 2) && !leftover(TECH_WORDS)) return { intent: "projects_by_tech", ents: { tech } };
  const cat = findCategory(rest);
  if (cat && (explicit || words <= 2) && !leftover(CAT_WORDS)) return { intent: "projects_by_category", ents: { cat } };
  const year = findYear(rest);
  if (year && (explicit || words <= 2) && !leftover(/ (\d{4}|last year|this year) /g)) return { intent: "projects_by_year", ents: { year } };
  const theme = findTheme(rest);
  if (theme && (explicit || (words === 1 && /s $/.test(rest)))) return { intent: "projects_by_theme", ents: { theme } };
  return null;
}

// ── deciding ────────────────────────────────────────────────────────────────

function projectSubIntent(q: string): string {
  if (/ (link|url|github|repo|repository|source|site|website|homepage|download|where can i (find|get|download)|where do i get) /.test(q)) return "project_link";
  if (/ (open|bring up|zeig) |show me the .* window /.test(q)) return "project_open";
  if (/ (when|what year|how old|release|released|made in) /.test(q)) return "project_when";
  if (/ (written in|built with|language|tech|stack|framework|made with) /.test(q)) return "project_tech";
  if (/ (stars?|popular|downloads?|famous) /.test(q)) return "project_stars";
  if (/ (install|setup|set up|get started|quick start|how do i use|how to use) /.test(q)) return "project_install";
  return "project_info";
}

function decide(q: string, raw: string, ents: Entities, e: Embedder | null): { intent: string; score: number; via: Reply["via"] } {
  const ranked = rank(raw, q, e);
  const top = ranked[0] ?? { intent: "unknown", score: 0 };
  const min = e ? MIN_SCORE.emb : MIN_SCORE.lex;
  const confident = top.score >= min;
  const familyOrWeak = FAMILY.has(top.intent) || !confident;
  const strongOther = confident && !FAMILY.has(top.intent) && top.score >= min + 0.2;

  // "the struktur article" is about the publication, not the project
  if (ents.project && / (article|post|blog|write ?up|paper|publication) /.test(q)) {
    const n = ents.project.name.toLowerCase();
    const pub = PUBLICATIONS.find((a) => a.title.toLowerCase().includes(n));
    if (pub) {
      ents.pub = pub;
      ents.project = null;
      return { intent: "pub_info", score: top.score, via: "entity" };
    }
  }
  if (ents.project && (!strongOther || ents.projectExact)) return { intent: projectSubIntent(q), score: top.score, via: "entity" };
  if (ents.pub && !strongOther) return { intent: top.intent === "latest_pub" ? "latest_pub" : "pub_info", score: top.score, via: "entity" };
  // "any php libraries", "does he do react": a tech plus a projects-ish word is a list request
  const listy = / (projects?|stuff|anything|any|librar(y|ies)|packages?|tools?|apps?|repos?|built|written|made|ones|work|does he (do|use|know|write|code)|has he (used|done|built)|got) /.test(q);
  if (ents.tech && (familyOrWeak || listy || top.score < min + 0.1)) return { intent: "projects_by_tech", score: top.score, via: "entity" };
  if (ents.theme && ents.cat && familyOrWeak) return { intent: "projects_by_theme", score: top.score, via: "entity" };
  if (ents.cat && (familyOrWeak || top.score < min + 0.1)) return { intent: "projects_by_category", score: top.score, via: "entity" };
  if (ents.year && familyOrWeak) return { intent: "projects_by_year", score: top.score, via: "entity" };
  if (ents.theme && (familyOrWeak || top.intent === "projects_by_theme")) return { intent: "projects_by_theme", score: top.score, via: "entity" };
  if (confident) return { intent: top.intent, score: top.score, via: "examples" };
  return { intent: "unknown", score: top.score, via: "fallback" };
}

function answer(intent: string, c: Ctx, ents: Entities): Out {
  switch (intent) {
    case "projects_by_tech":
      if (ents.tech) return projectsByTech(c, ents.tech.label, ents.tech.test, ents.tech.key);
      break;
    case "projects_by_category":
      if (ents.cat) return projectsByCategory(ents.cat.type, ents.cat.plural);
      break;
    case "projects_by_year":
      if (ents.year) return projectsByYear(ents.year);
      break;
    case "projects_by_theme":
      if (ents.theme) return projectsByTheme(ents.theme.i);
      break;
    case "pub_info":
      if (ents.pub) return { text: describePub(ents.pub), ref: { intent: "pub_info", pub: ents.pub.slug } };
      break;
    case "navigate": {
      const page = findPage(c.q);
      if (page) return navOut(page);
      break;
    }
  }
  if (ents.project && (intent === "project_info" || PROJECT_SUB.includes(intent))) return projectDetail(intent, ents.project);
  const r = REPLIES[intent] ?? REPLIES.unknown;
  const out = r(c);
  const o = typeof out === "string" ? { text: out } : out;
  return { ...o, ref: { intent, ...o.ref } };
}

// ── games ───────────────────────────────────────────────────────────────────

const RPS = ["rock", "paper", "scissors"] as const;
const RPS_DE: Record<string, (typeof RPS)[number]> = { stein: "rock", papier: "paper", schere: "scissors" };
function playRps(q: string): Out | null {
  const w = q.trim().split(" ").find((x) => (RPS as readonly string[]).includes(x) || x in RPS_DE);
  if (!w) return null;
  const you = (RPS_DE[w] ?? w) as (typeof RPS)[number];
  const me = RPS[Math.floor(Math.random() * 3)];
  const beats = (a: string, b: string) => (a === "rock" && b === "scissors") || (a === "paper" && b === "rock") || (a === "scissors" && b === "paper");
  const result =
    you === me
      ? pick("rps-tie", ["Tie. Even at this I'm mediocre.", "Draw. Typical."])
      : beats(me, you)
        ? pick("rps-win", ["I win. First win in years. Let me have this.", "Ha. I win. I'll frame it."])
        : pick("rps-lose", ["You win. Of course you do.", "I lose. Add it to the list."]);
  return {
    text: `${me[0].toUpperCase() + me.slice(1)}. ${result} Again? Rock, paper or scissors.`,
    ref: { intent: "rps", game: "rps" },
    pose: you === me ? "sigh" : beats(me, you) ? "cool" : "sulk",
  };
}

const RIDDLE_ANSWERS = [
  { a: / (keyboard|piano) /, answer: "a keyboard" },
  { a: / towel /, answer: "a towel" },
  { a: / breath /, answer: "breath. Which I'm always short of" },
  { a: / bottle /, answer: "a bottle. Of beer, ideally" },
  { a: / (cold|flu|virus|feelings?) /, answer: "a cold. Or feelings" },
];

function game(q: string, raw: string, ref: Ref | undefined): Out | null {
  if (!ref?.game) return null;
  if (ref.game === "rps") return playRps(q);
  if (ref.game === "knock1") {
    const who = raw.trim().replace(/[?!.]+$/, "");
    if (!who || who.length > 40) return null;
    return { text: `*exhales* ${who} who?`, ref: { intent: "knock_knock", game: "knock2", knock: who } };
  }
  if (ref.game === "knock2")
    return {
      text: pick("knock-end", ["…I've heard better. From a stapler.", "*stares* That was a joke? Okay. *slow clap*", "Ha. Ha. I laughed internally. Very internally."]),
      pose: "eyeroll",
      ref: { intent: "knock_knock" },
    };
  if (ref.game === "riddle" && ref.riddle != null) {
    const r = RIDDLE_ANSWERS[ref.riddle];
    if (!r) return null;
    if (r.a.test(q)) return { text: pick("riddle-ok", ["Correct. Ugh. You're smarter than you look. Than I look, anyway.", "Right. Annoyingly right."]), ref: { intent: "riddle" } };
    if (/ (give up|no idea|dunno|tell me|what is it|keine ahnung) /.test(q)) return { text: `It's ${r.answer}. Obviously.`, ref: { intent: "riddle" } };
    return { text: `Nope. It's ${r.answer}. Better luck next time. I never have any.`, ref: { intent: "riddle" }, pose: "eyeroll" };
  }
  return null;
}

// ── entry point ─────────────────────────────────────────────────────────────

const SOFT_RULES = new Set(["beer", "email", "ferrari", "matrix", "twitter", "regex", "hello_world", "rps", "dice", "coin"]);
const NO_REPEAT_NOTE = new Set(["joke", "coin", "dice", "random_number", "rps", "riddle", "eight_ball", "time", "date", "more", "tell_more", "ordinal", "ack", "yes", "no", "laugh", "math"]);

export function think(raw: string, history: Turn[], route: PageId | null, windows: WinSnap[], embedder: Embedder | null, mode: BrainMode): Reply {
  const text = raw.trim();
  const prev = lastRef(history);
  const shape = (intent: string, t: string, pose?: Out["pose"]): Reply => ({ text: t, intent, via: "shape", pose, ref: { intent } });

  if (!text) return shape("empty", pick("empty", ["You sent nothing. Relatable.", "…Silence. My favourite kind of conversation."]));
  if (text.length > 400) return shape("long", pick("long", ["TL;DR. I'm a paperclip, I hold short documents. Ask me something in one sentence.", "That's a lot of words. I read the first three and needed a cigarette."]), "sigh");
  if (/https?:\/\/|www\.\w/.test(text)) return shape("url", pick("url", ["I'm not clicking that. I've seen things.", "A link? From a stranger? My mother warned me about this. She was a wire spool."]), "eyeroll");
  if (EMOJI_ONLY.test(text) && !/^\d+$/.test(text)) return shape("emoji", pick("emoji", ["Emoji. Cute. I respond only in sighs. *sigh*", "I don't speak emoji. I speak smoke signals.", "That's nice. Here's mine: *exhales*"]));

  const letters = text.replace(/[^A-Za-zÄÖÜäöü]/g, "");
  const caps = letters.length >= 6 && letters.replace(/[^A-ZÄÖÜ]/g, "").length / letters.length > 0.8;
  const q = normalize(text);
  const de = isGerman(q);
  const ents0 = entities(q);
  const ctx: Ctx = { q, raw: text, ents: ents0, prev, route, windows, mode, de };

  const finish = (r: Reply): Reply => {
    if (de && DE[r.intent]) r.text = pick(`de-${r.intent}`, DE[r.intent]!);
    else if (de && r.via !== "game" && r.via !== "math")
      r.text = `${pick("de-pre", ["Auf Deutsch? *seufz* Ich antworte auf Englisch, das deprimiert mich weniger:", "Deutsch, hm. Okay, auf Englisch:"])} ${r.text}`;
    if (caps) r.text = `${pick("caps", ["WHY ARE WE YELLING.", "Inside voice, please.", "No need to shout. My ears are imaginary but sensitive."])} ${r.text}`;
    const users = history.filter((t) => t.role === "user").map((t) => normalize(t.text));
    let streak = 0;
    for (let i = users.length - 1; i >= 0 && users[i] === q; i--) streak++;
    const earlier = users.lastIndexOf(q);
    if (!NO_REPEAT_NOTE.has(r.intent) && r.via !== "game") {
      if (streak >= 2) r.text = `${pick("again2", ["Again?! That's the same thing. Again.", "You've asked that three times now. I'm counting. I have time."])} ${r.text}`;
      else if (streak === 1) r.text = `${pick("again1", ["Like I said a message ago:", "Again? Fine."])} ${r.text}`;
      else if (earlier >= 0) r.text = `Like I said ${users.length - earlier} messages ago: ${r.text}`;
    }
    if (r.intent === "clippy" && users.filter((u) => / (clippy|clippit) /.test(u)).length >= 2)
      Object.assign(r, {
        text: "That's it. Third time. I'm NOT Clippy. I'm going to go sulk in the tray and think about my cousin's success.",
        pose: "angry",
        fx: { kind: "angry" },
      });
    return r;
  };

  // a running game wins
  const g = game(q, text, prev);
  if (g) return finish({ ...g, intent: g.ref?.intent ?? "game", via: "game" });
  if (/^ (rock|paper|scissors|stein|papier|schere) $/.test(q)) return finish({ ...playRps(q)!, intent: "rps", via: "game" });
  if (isOtherLanguage(text, q) && !de) return finish(shape("other_language", pick("lang", ["I only speak depressed. And a bit of German. English works best.", "No hablo. Je ne parle pas. I speak English, German and sighs."])));

  // arithmetic
  const n = /\d/.test(text) && !/^\s*\d{4}\s*\??$/.test(text) ? math(text) : null;
  if (n !== null) {
    const v = Number.isFinite(n) ? Math.round(n * 1e9) / 1e9 : n;
    const t = !Number.isFinite(v)
      ? "Infinity. Like my sadness. Don't divide by zero, it hurts."
      : /^\s*(what('?s| is) )?2\s*\+\s*2\s*\??$/i.test(text)
        ? pick("2+2", ["4. Or 5, in this economy.", "4. Groundbreaking. I'll alert the press."])
        : `${v}. ${pick("math", ["Do your own homework next time.", "I'm a paperclip, not a calculator. And yet.", "There. Math. Happy?"])}`;
    return finish({ text: t, intent: "math", via: "math", ref: { intent: "math" } });
  }

  // "the second one", "number 3", "#2" while a list is on screen
  if (prev?.list && /^ (?:(?:and|ok|okay|so) )?(?:(?:tell me|what) about |show me |open )?(?:the )?(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|last|latter|\d+(?:st|nd|rd|th)?|number \d+|no \d+|nr \d+|# ?\d+|erste|zweite|dritte|letzte)(?: one)?(?: please)? $/.test(q)) {
    const fu = followUp("ordinal", q, prev);
    if (fu) return finish({ ...fu, intent: "ordinal", via: "followup" });
  }

  // high-precision rules (a project name beats the softer ones: "beer robot")
  const r1 = rule(q);
  const r0 = ents0.project && r1 && SOFT_RULES.has(r1) ? null : r1;
  if (r0) {
    const out = followUp(r0, q, prev) ?? answer(r0, ctx, ents0);
    return finish({ ...out, intent: r0, via: "rule" });
  }

  // "what about X" / "and X?"
  const ell = elliptical(q, prev);
  if (ell) {
    const ents = { ...ents0, ...ell.ents } as Entities;
    return finish({ ...answer(ell.intent, { ...ctx, ents }, ents), intent: ell.intent, via: "ellipsis" });
  }

  // "will I …" / "should I …": the magic 8-ball
  if (/^ (will i|should i|shall i|am i going to|is it going to|will it|will my|will we|do you think i|soll ich|werde ich) /.test(q) && !ents0.project && !/ (hire|contact|email) /.test(q))
    return finish({ ...answer("eight_ball", ctx, ents0), intent: "eight_ball", via: "rule" });

  const d = decide(q, text, ents0, embedder);
  const fu = followUp(d.intent, q, prev);
  if (fu) return finish({ ...fu, intent: fu.ref?.intent && PROJECT_SUB.includes(fu.ref.intent) && !PROJECT_SUB.includes(d.intent) ? fu.ref.intent : d.intent, via: "followup", score: d.score });
  // a question about "it" with no project anywhere: answer the general version
  if (PROJECT_SUB.includes(d.intent) && !ents0.project && !prev?.project && !prev?.pub) {
    const general: Record<string, string> = { project_tech: "stack", project_stars: "starred", project_link: "github", project_when: "newest", project_install: "help", project_open: "featured" };
    d.intent = general[d.intent] ?? d.intent;
  }
  // a follow-up with nothing to follow, plus words we don't know: not a follow-up
  if (["more", "tell_more", "ordinal", "which_best"].includes(d.intent) && tokens(q).some((t) => !knownWord(t))) d.intent = "unknown";
  if (d.intent === "unknown" && isGibberish(` ${text.toLowerCase()} `))
    return finish(shape("gibberish", pick("gib", ["Did you fall asleep on the keyboard? Same.", "asdfgh to you too.", "Bless you.", "Is that Rust? It looks like Rust error output."]), "eyeroll"));
  if (d.intent === "unknown" && tokens(q).length === 0) return finish(shape("ack", pick("ack0", ["Mhm.", "*exhales*"])));
  return finish({ ...answer(d.intent, ctx, ents0), intent: d.intent, via: d.via, score: d.score });
}

// ── openers ─────────────────────────────────────────────────────────────────

export function greeting(route: PageId): string {
  return pick(`greet-${route}`, {
    about: [
      "*exhales* It looks like you're trying to find out who Lukas is. Want help? I'm contractually obligated to ask.",
      "Oh, you're reading his About page. Bold. Want the short version? It's still long.",
    ],
    projects: [
      `It looks like you're browsing ${PROJECTS.length} projects. Want me to find one? I won't enjoy it.`,
      `${PROJECTS.length} projects. He made all of these and I can't even make it to Friday. Need help?`,
    ],
    research: [
      `It looks like you're doing research. The newest piece is "${PUBLICATIONS[0].short}". Want the gist, so you can pretend you read it?`,
      "Research, huh. Want a summary? I skim professionally.",
    ],
    contact: [
      "It looks like you're writing a letter. I'd help, but last time I helped someone write a letter they replaced me. Need his email?",
      "Contact page. You want to talk to Lukas, not me. Everybody does. Need the address?",
    ],
  }[route]);
}

export function hookLine(kind: "project" | "pub", name: string) {
  return kind === "project"
    ? pick("hook-p", [`It looks like you're reading about ${name}. Want me to explain it? I'll be condescending, but brief.`, `${name}, huh? *sigh* Want the summary, or are you going to read all of it like an overachiever?`])
    : pick("hook-a", [`It looks like you're reading "${name}". Want the gist in two sentences so you can pretend you read it?`, `"${name}". Long one. Want the short version? I've got time. I've only got time.`]);
}

export function chipsFor(route: PageId | null): string[] {
  const fun = pick("chip-fun", [
    ["Got a cigarette?", "Tell me a joke"],
    ["Rock paper scissors", "Are you Clippy?"],
    ["Take a smoke break", "Do a barrel roll"],
    ["Got a light?", "Haiku please"],
  ]);
  switch (route) {
    case "about":
      return ["Who is Lukas?", "What's immocore?", ...fun];
    case "projects":
      return ["Featured projects", "What about Rust?", ...fun];
    case "research":
      return ["Latest article?", "What's the thesis about?", ...fun];
    case "contact":
      return ["How can I reach Lukas?", "Can I hire him?", ...fun];
    default:
      return ["Who is Lukas?", ...fun];
  }
}
