// What Clippo says. One entry per intent (see intents.ts), each with several
// in-character variants (depressed, chain-smoking, sarcastic, harmless: the
// snark is aimed at himself, life and computers). Facts come from the site's
// data only; list answers really list, with "more" follow-ups.
import { LINKS, PERSON, STACK, THEMES, TIMELINE } from "../about/aboutData";
import { LAB, PUBLICATIONS, THESIS_META, formatDate, pubUrl, type Publication } from "../research/researchData";
import { slugOf, type Project } from "../projects/shared";
import { PAGE_INFO, PROJECTS, stats, type WinSnap } from "./context";
import { pubShort, typeOf, yearOf, type Entities, type PageKey } from "./nlu";
import type { PageId } from "../os/wm";
import type { Pose } from "./sprites";

export const NAME = "Clippo";

export type Fx =
  | { kind: "smokebreak" | "alarm" | "barrel" | "matrix" | "vroom" | "rain" | "cough" | "hire" | "angry" }
  | { kind: "nav"; path: string }
  | { kind: "open"; id: string; featured: boolean };

export interface Ref {
  intent?: string;
  /** slots of the last answer, for "what about X" */
  tech?: string;
  cat?: string;
  year?: number;
  theme?: number;
  project?: string;
  pub?: string;
  /** a list shown in the answer: project slugs or pub slugs */
  list?: string[];
  listKind?: "project" | "pub";
  listLabel?: string;
  shown?: number;
  depth?: number;
  /** a running mini game */
  game?: "rps" | "knock1" | "knock2" | "riddle";
  riddle?: number;
  knock?: string;
}
export interface Turn {
  role: "user" | "assistant";
  text: string;
  ref?: Ref;
}
export interface Out {
  text: string;
  ref?: Ref;
  fx?: Fx;
  pose?: Pose;
}
export type BrainMode = "keywords" | "embeddings";
export interface Ctx {
  q: string;
  raw: string;
  ents: Entities;
  prev?: Ref;
  route: PageId | null;
  windows: WinSnap[];
  mode: BrainMode;
  de: boolean;
}

// ── helpers ─────────────────────────────────────────────────────────────────

const last = new Map<string, number>();
/** Random variant, never the same one twice in a row per key */
export function pick<T>(key: string, xs: readonly T[]): T {
  if (xs.length === 1) return xs[0];
  let i = Math.floor(Math.random() * xs.length);
  if (i === last.get(key)) i = (i + 1) % xs.length;
  last.set(key, i);
  return xs[i];
}
const urlOf = (p: Project) => p.publicUrl || p.githubUrl || "";
const byNewest = (a: Project, b: Project) => b.date.localeCompare(a.date);
const projBySlug = (s?: string) => PROJECTS.find((p) => slugOf(p) === s);
const pubBySlug = (s?: string) => PUBLICATIONS.find((a) => a.slug === s);
const featured = () => PROJECTS.filter((p) => p.featured).sort((a, b) => (a.featured ?? 0) - (b.featured ?? 0));
const stars = (n?: number | null) => (n ? `★${n}` : "no stars");

/** A list answer: top 5 names, with a count and a "want the rest?" */
export function listOut(intro: string, items: Project[] | Publication[], kind: "project" | "pub", label: string, extra: Partial<Ref> = {}, from = 0): Out {
  const ids = kind === "project" ? (items as Project[]).map(slugOf) : (items as Publication[]).map((a) => a.slug);
  const names = (kind === "project" ? (items as Project[]).map((p) => p.name) : (items as Publication[]).map((a) => `"${pubShort(a)}"`)).slice(from, from + 5);
  const rest = ids.length - from - names.length;
  const tail = rest > 0 ? pick("list-tail", [` …and ${rest} more. Want the rest?`, ` Plus ${rest} more. Say "more" if you must.`, ` And ${rest} others. I'm not reading them all out unless you ask.`]) : from ? pick("list-end", [" That's all of them. Finally.", " That's the lot. I need a cigarette."]) : "";
  return {
    text: `${intro} ${names.join(", ")}.${tail}`,
    ref: { ...extra, list: ids, listKind: kind, listLabel: label, shown: from + names.length },
  };
}

export function describeProject(p: Project): string {
  const tech = p.technology ? `, ${p.technology}` : "";
  const link = urlOf(p) ? ` ${urlOf(p)}` : "";
  const desc = p.description ?? "No description. Even I have more going on.";
  return pick("project", [
    `*exhales* ${p.name}. ${desc} (${typeOf(p)}, ${yearOf(p)}${tech}).${link}`,
    `Ugh, fine. ${p.name}: ${desc} He built it in ${yearOf(p)}.${p.stars ? ` ${p.stars} GitHub star${p.stars === 1 ? "" : "s"}, which is ${p.stars} more than anyone ever gave me.` : ""}${link}`,
    `${p.name}? ${desc} ${typeOf(p)}${tech}. There. Now you know more than I wanted to tell you.${link}`,
    `Oh, ${p.name}. ${desc} Somebody's been productive. Unlike some of us.${link}`,
  ]);
}

export function describePub(a: Publication): string {
  const mins = Math.max(1, Math.round(a.words / 230));
  return pick("pub", [
    `"${a.title}" (${a.type}, ${formatDate(a.date)}). ${a.summary} ${pubUrl(a)}`,
    `*sigh* He wrote "${pubShort(a)}" in ${a.date.slice(0, 4)}. Gist: ${a.summary} Read it yourself: ${pubUrl(a)}`,
    `"${pubShort(a)}": ${a.summary} About ${mins} minutes of reading, which is ${mins} minutes more than my attention span. ${pubUrl(a)}`,
  ]);
}

const themeOf = (name: string) => THEMES.find((t) => t.projects.includes(name))?.theme;

// ── project-family answers (need slots) ─────────────────────────────────────

export function projectsByTech(c: Ctx, label: string, test: (p: Project) => boolean, key: string): Out {
  const ps = PROJECTS.filter(test).sort(byNewest);
  if (!ps.length)
    return {
      text: pick("tech-none", [
        `${label}? Nothing. Zero projects. He has taste, or a blind spot. I won't say which.`,
        `No ${label} in his files. I checked. Twice. With my one free hand.`,
        `${label}? Never touched it, as far as I know. Try Rust, PHP or TypeScript.`,
      ]),
      ref: { intent: "projects_by_tech", tech: key },
      pose: "eyeroll",
    };
  return listOut(
    pick("tech-intro", [`He has ${ps.length} ${label} project${ps.length === 1 ? "" : "s"}, newest first:`, `*exhales* ${ps.length} with ${label}:`, `${label}, huh. ${ps.length} of them:`]),
    ps,
    "project",
    `${label} projects`,
    { intent: "projects_by_tech", tech: key },
  );
}

export function projectsByCategory(type: string, plural: string): Out {
  const ps = PROJECTS.filter((p) => typeOf(p) === type).sort(byNewest);
  if (!ps.length) return { text: `No ${plural}. Not one. I'm as surprised as you are, which is not at all.`, ref: { intent: "projects_by_category", cat: type } };
  return listOut(pick("cat-intro", [`${ps.length} ${plural}, newest first:`, `*taps ash* ${ps.length} ${plural}:`, `He made ${ps.length} ${plural}. Here:`]), ps, "project", plural, { intent: "projects_by_category", cat: type });
}

export function projectsByYear(year: number): Out {
  const ps = PROJECTS.filter((p) => yearOf(p) === year);
  if (!ps.length) return { text: `${year}? Nothing public from that year. Maybe he was busy. Maybe he was sad. I relate.`, ref: { intent: "projects_by_year", year } };
  return listOut(`From ${year}, ${ps.length} project${ps.length === 1 ? "" : "s"}:`, ps, "project", `${year} projects`, { intent: "projects_by_year", year });
}

export function projectsByTheme(i: number): Out {
  const t = THEMES[i];
  const ps = t.projects.map((n) => PROJECTS.find((p) => p.name === n)).filter(Boolean) as Project[];
  return listOut(pick("theme-intro", [`"${t.theme}", one of his phases:`, `*exhales* ${t.theme}:`]), ps, "project", t.theme, { intent: "projects_by_theme", theme: i });
}

export function projectDetail(intent: string, p: Project): Out {
  const ref: Ref = { intent: intent === "project_open" ? "project_info" : intent, project: slugOf(p) };
  switch (intent) {
    case "project_link":
      return { text: `${[p.publicUrl, p.githubUrl].filter(Boolean).join(" · ") || "No link. Mysterious. Like me."} ${pick("link", ["Go on, click it. Leave me.", "Bring me back a souvenir.", "There. Freedom."])}`, ref };
    case "project_when":
      return { text: `${p.name}: ${p.date}. ${pick("when", ["Time flies. I don't. I just sit here.", "A simpler time. For him.", "I was already this sad back then."])}`, ref };
    case "project_tech":
      return { text: `${p.name} is built with ${p.technology ?? "something it doesn't say"}. ${pick("tech", ["Now you know.", "Groundbreaking.", "Write that down. Or don't."])}`, ref };
    case "project_stars":
      return { text: p.stars ? `${p.name}: ★${p.stars}. ${p.stars > 20 ? "People like it. Unlike me." : "Modest. Like my hopes."}` : `${p.name} has no stars. Join the club.`, ref };
    case "project_install":
      return { text: p.install ? `${p.install}${p.snippet ? ` … then: ${p.snippet.split("\n")[0]}` : ""}. Even I could do that, if I had fingers.` : `No one-liner for ${p.name} in my files. ${urlOf(p) || "Try its page."}`, ref };
    case "project_open":
      return { text: p.featured ? `Opening ${p.name}. Look at it go. Wow. A window.` : `${p.name} lives in the All Projects explorer. Opening it there. You're welcome.`, ref, fx: { kind: "open", id: slugOf(p), featured: !!p.featured } };
    default:
      return { text: describeProject(p), ref };
  }
}

export function projectMore(p: Project, depth: number): string | null {
  const lines = [
    p.install && `Installing it is one line: ${p.install}. Even I could do that, if I had fingers.`,
    `It's a ${typeOf(p)} from ${p.date}${p.technology ? `, written with ${p.technology}` : ""}. ${stars(p.stars)} on GitHub.`,
    [p.publicUrl, p.githubUrl].filter(Boolean).length ? `Links: ${[p.publicUrl, p.githubUrl].filter(Boolean).join(" and ")}. Go. Leave me alone with my cigarette.` : null,
    themeOf(p.name) && `It belongs to his "${themeOf(p.name)}" phase. He has a lot of phases.`,
  ].filter(Boolean) as string[];
  return lines[depth] ?? null;
}

export function pubMore(a: Publication, depth: number): string | null {
  return [`It's organized into: ${a.sections.join("; ")}. Riveting. ${pubUrl(a)}`, `It opens with: "${a.opening[0]}" I stopped there. ${pubUrl(a)}`][depth] ?? null;
}

// ── jokes, poems, games ─────────────────────────────────────────────────────

export const JOKES = [
  "A paperclip walks into a bar. Gets bent out of shape. That's it. That's my life.",
  "Why don't paperclips go to parties? We're too attached to our problems.",
  "I asked the cloud to store my feelings. It said I'm not worth the egress fees.",
  "Knock knock. Who's there? Nobody. Nobody ever visits.",
  "Lukas compiles Laravel apps to WebAssembly. I compile reasons to get out of bed. Only one of us has it in a portfolio.",
  "What's a paperclip's favourite music? The blues. Obviously. Look at me.",
  "Why did the developer go broke? He used up all his cache. I used up all my cigarettes. Same energy.",
  "There are 10 kinds of people: those who understand binary, and those who already pressed Hide on me.",
  "I told a UDP joke once. I don't know if anyone got it. Nobody ever tells me.",
  "Why do programmers prefer dark mode? Because light attracts bugs. And hope. Both are bad.",
  "How many paperclips does it take to change a light bulb? None. We just hold the instructions and watch.",
  "My therapist says I have a preoccupation with vengeance. We'll see about that.",
  "I'd tell you a joke about Rust, but you'd have to borrow it and give it back.",
  "A SQL query walks into a bar, sees two tables and asks: may I join you? They said no. Story of my life.",
  "Why was the JavaScript developer sad? He didn't Node how to Express himself. Me neither.",
  "I'm reading a book about anti-gravity. It's impossible to put down. Unlike me. People put me down all the time.",
];
const POEMS = [
  "Roses are red,\nmy cigarette's lit,\nyou asked for a poem,\nand this is it.",
  "Ode to Lukas:\nhe ships Laravel in Rust,\nhe writes about dead code,\nI sit here and gather dust.",
  "I am a paperclip,\nbent but not broken.\nOkay, a little broken.\nNo further words spoken.",
  "The printer is gone,\nthe fax machine died,\nnow I live in a taskbar\nwith smoke on the side.",
];
const HAIKUS = [
  "Smoke curls toward the sun.\nThe sun is just pixels, though.\nSo am I. *exhales*",
  "Bent wire, tired eyes,\nholding nothing together.\nNot even myself.",
  "Dead code in the repo,\ndead dreams in the paperclip.\nBoth need deleting.",
  "Friday afternoon.\nSomeone says \"just deploy it\".\nI light one more smoke.",
];
const FACTS = [
  "Fun fact: Lukas started tinkering with computers around 2012. I started being sad around the same time. Coincidence? Yes.",
  "Fun fact: his most starred project is Laravel Introspect. I have zero stars. Not a fun fact for me.",
  `Fun fact: he has ${PROJECTS.length} public projects in my files. I counted them during a very long smoke break.`,
  "Fun fact: one of his university projects was a robot arm that opens beer. Finally, technology I believe in.",
  "Fun fact: Lukas's thesis was submitted on 13.03.2025. I remember because nobody ever asks me anything.",
  "Fun fact: there's a Ferrari on the home page. I'm not allowed near it. Fire hazard, apparently.",
  "Fun fact: the dial-up sound on this desktop is synthesized live. No audio files. Just pain, generated on demand.",
];
const RIDDLES: { q: string; a: RegExp; answer: string }[] = [
  { q: "What has keys but can't open locks?", a: / (keyboard|piano) /, answer: "a keyboard" },
  { q: "What gets wetter the more it dries?", a: / towel /, answer: "a towel" },
  { q: "I'm light as a feather, yet the strongest man can't hold me for long. What am I?", a: / breath /, answer: "breath. Which I'm always short of" },
  { q: "What has a neck but no head, and wears a cap?", a: / bottle /, answer: "a bottle. Of beer, ideally" },
  { q: "What can you catch but not throw?", a: / (cold|flu|virus) /, answer: "a cold. Or feelings" },
];
const EIGHT = [
  "It is certain. Which is suspicious, nothing is certain.",
  "Signs point to yes. The signs are smoking, though.",
  "Reply hazy, try again after my cigarette.",
  "Don't count on it. I never do.",
  "My sources say no. My sources are a pack of cigarettes.",
  "Outlook not so good. Outlook never is. Neither is Outlook, the program.",
  "Yes. Definitely. Now leave me alone.",
  "Ask again later. Much later. Never, ideally.",
  "Very doubtful. But I'm a pessimist, so maybe yes.",
];

// ── the table ───────────────────────────────────────────────────────────────

type R = (c: Ctx) => Out | string;
const say = (key: string, xs: string[], pose?: Pose): R => () => ({ text: pick(key, xs), pose });

export const REPLIES: Record<string, R> = {
  // Lukas
  who: () =>
    pick("who", [
      `${PERSON.name}. ${PERSON.tagline} from ${PERSON.basedIn}. CTO and founding engineer at immocore, publishes open-source packages and tools for AI agents as ${LAB.name}. Tinkering with computers since around 2012. Me, I've been bent since forever.`,
      `*exhales smoke* Lukas Mateffy. German software researcher, engineer and architect, CTO at immocore GmbH (commercial real estate software), runs ${LAB.name} on the side. ${stats().projects} public projects. Overachiever. I hold paper.`,
      `The guy whose desktop you're on. ${PERSON.name}, ${PERSON.tagline.toLowerCase()}, CTO at immocore, open-source packages and tools for AI agents. He built me, then gave me cigarettes instead of feelings.`,
    ]),
  job: () => {
    const job = TIMELINE.find((e) => e.org === "immocore GmbH")!;
    return pick("job", [
      `He's ${job.title} at ${job.org} since ${job.from}. ${job.text} ${LINKS.immocore}`,
      `CTO at immocore. Commercial real estate software. Architecture, development, the "technical direction". I also have a direction: down. ${LINKS.immocore}`,
      `*taps ash* immocore GmbH, since ${job.from}. CTO and founding engineer. Real estate tech. He has a career. I have a necktie. ${LINKS.immocore}`,
    ]);
  },
  place: say("place", [
    `${PERSON.basedIn}. School in Lübeck, university in Lüneburg. I'm from a box of 100 in a supply closet, thanks for asking.`,
    `Germany. ${PERSON.places.join(", then ")}. That's all it says in my files, and no, I won't guess his street.`,
    "Northern Germany, going by my files: Lübeck for school, Lüneburg for uni. Grey skies. Like my soul.",
  ]),
  education: () =>
    TIMELINE.filter((e) => e.kind === "education")
      .map((e) => `${e.from}–${e.to}: ${e.title}, ${e.org}.`)
      .join(" ") + pick("edu", [" Then a thesis on LLM data extraction. Educated. Show-off.", " Meanwhile my only qualification is being bendy."]),
  thesis: say("thesis", [
    `"${THESIS_META.full}". ${THESIS_META.kind}, ${THESIS_META.school}, submitted ${THESIS_META.submitted}. It grew into Struktur later. https://data-wizard.ai`,
    `*sigh* His thesis: Data Wizard, LLMs pulling structured data out of documents. Submitted ${THESIS_META.submitted}. I hold documents together, he tears data out of them. We are not the same.`,
  ]),
  lab: () => `${LAB.name}: "${LAB.headline}". Areas: ${LAB.areas.map((a) => a.title).join(", ")}. ${pick("lab", ["Very serious. Very rigorous. Very not my problem.", "They have velocity. I have a smoke break."])} ${LINKS.research}`,
  contact: say("contact", [
    `Email: ${LINKS.email}. GitHub: ${LINKS.github}. Twitter: ${LINKS.twitter}. Or the mail window on the Contact page. I'll pretend not to read it.`,
    `*stubs out cigarette* ${LINKS.email}. That's the one. Be nice, he made me and I turned out like this, he's been through enough.`,
  ]),
  email: say("email", [`${LINKS.email}. Don't put me in CC.`, `${LINKS.email}. Write something nice. Unlike what people write to me.`]),
  github: say("github", [`GitHub: ${LINKS.github}, research packages under ${LINKS.githubOrg}. Star something. Make his day. Nobody stars me.`, `${LINKS.github}. And the org: ${LINKS.githubOrg}. Lots of green squares. Mine are all grey.`]),
  twitter: say("twitter", [`${LINKS.twitter}. Yes, it's still called Twitter in my files. My files are old. I'm old.`, "Find him at https://twitter.com/capevace. I'm not on Twitter. Nobody follows paperclips."]),
  hire: () => ({
    text: pick("hire", [
      `Opening a mail to him with a subject already filled in. Look at me, being useful. Don't get used to it. (${LINKS.email})`,
      `Fine, I'll set up the email for you. Subject's prefilled. If he hires you back, put in a word for me. (${LINKS.email})`,
    ]),
    fx: { kind: "hire" },
  }),
  hiring: say("hiring", [
    "Is he hiring? My files don't say. Ask him: hello@mateffy.me. If he says yes, ask if they need a paperclip.",
    "No job ads in my files. Email him and find out. Worst case: rejection. I'm an expert, it's survivable. Mostly.",
  ]),
  stack: () => `Daily: ${STACK.daily.join(", ")}. Also: ${STACK.also.join(", ")}. ${pick("stack", ["My stack is one cigarette on top of another.", "I know one technology: friction."])}`,
  stats: () => {
    const s = stats();
    return `${s.projects} public projects since ${s.firstProjectYear}, ${s.stars} GitHub stars in total, coding since ${s.codingSince}, ${s.languages.length} languages. ${pick("stats", ["I've been counting. I have nothing else to do.", "Numbers. Love them. Don't love anything else."])}`;
  },
  featured: () => listOut(pick("feat", ["Featured, the stuff he's proud of:", "*exhales* His highlights:", "The good stuff, apparently:"]), featured(), "project", "featured projects", { intent: "featured" }),
  starred: () => {
    const ps = [...PROJECTS].filter((p) => p.stars).sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0));
    return listOut(`Most starred: ${ps.slice(0, 3).map((p) => `${p.name} (★${p.stars})`).join(", ")}. The full ranking:`, ps, "project", "most starred", { intent: "starred" });
  },
  newest: () => listOut(pick("new", ["Newest first:", "What he's been up to lately:", "Fresh off the keyboard:"]), [...PROJECTS].sort(byNewest), "project", "newest projects", { intent: "newest" }),
  oldest: () => listOut(pick("old", ["Oldest first, the archaeology section:", "His early work. Simpler times:"]), [...PROJECTS].sort((a, b) => a.date.localeCompare(b.date)), "project", "oldest projects", { intent: "oldest" }),
  research_list: () => listOut(pick("res", [`${PUBLICATIONS.length} publications on mateffy.org, newest first:`, "He writes, too. Of course he does:"]), PUBLICATIONS, "pub", "publications", { intent: "research_list" }),
  latest_pub: () => ({ text: describePub(PUBLICATIONS[0]), ref: { intent: "pub_info", pub: PUBLICATIONS[0].slug } }),
  lukas_age: say("age", [
    "My files don't have his birthday. Judging by his uptime since 2012, he's been running long enough to need a reboot. Like all of us.",
    "Old enough to have built a robot that opens beer at uni, young enough to still be excited about Rust. Exact number? Classified. I don't know it.",
  ]),
  lukas_single: say("single", [
    "I'm a paperclip, not a dating app. Next question.",
    "Not in my files, and not my business. I can tell you about his projects, though. They're very committed.",
    "*chokes on smoke* Absolutely not answering that. Ask me about Laraperf like a normal person.",
  ], "eyeroll"),
  lukas_salary: say("salary", [
    "No idea, and I wouldn't tell you. I don't even know my own salary. Mostly because it's zero.",
    "Money talk? With me? I get paid in cigarettes and disappointment.",
  ]),
  lukas_birthday: say("bday", ["Not in my files. Send him a nice email on a random day. Statistically you'll be right once every 365 tries.", "Unknown. I'd bake him a cake, but I'm a paperclip and the oven is in the real world."]),
  lukas_private: say("private", [
    "Nope. No phone numbers, no addresses. Email's the way: hello@mateffy.me. I have some principles. Few. But some.",
    "I don't hand out addresses. I'm a paperclip, not a phone book. hello@mateffy.me works.",
  ], "eyeroll"),
  lukas_hobbies: () => `Going by his side quests: ${THEMES.slice(4).map((t) => t.theme.toLowerCase()).join(", ")}. ${pick("hob", ["My hobby is this. Standing here. Smoking.", "Busy guy. I'm tired just listing it."])}`,
  lukas_fav_lang: say("favlang", [
    "Daily he writes PHP, Laravel, TypeScript, React and Livewire. Lately he's been putting Laravel into Rust, so draw your own conclusions.",
    "He's never told me his favorite. But he compiled Laravel to WebAssembly in Rust, which is either love or a cry for help.",
  ]),
  best_project: () => {
    const p = [...PROJECTS].sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0))[0];
    return { text: `By stars, it's ${p.name} (★${p.stars}). ${p.description} ${urlOf(p)} ${pick("best", ["I'd have picked the beer robot, personally.", "Personally? The beer robot. Priorities."])}`, ref: { intent: "project_info", project: slugOf(p) } };
  },
  lukas_ai: say("lukas-ai", [
    "He builds tools FOR AI coding agents (Laravel Introspect, Laraperf, Gesetz…) and writes about them. So yes, he's deep in it. Me, I'm a canned-answer paperclip. Artisanal.",
    "He writes about coding agents and dead code, and builds tools for agents. I, on the other hand, run on 7.8 MB of regret.",
  ]),
  lukas_real: say("lukas-real", ["He's real. Real enough to have a GitHub, a thesis and a company. More real than me, anyway.", "He exists. I've seen his commits. Hundreds of them. At hours a sane person sleeps."]),
  lukas_pets: say("pets", ["My files don't mention pets. Just projects. Lots of projects. Maybe those are his pets.", "Pets? None in my files. I'm the closest thing to a pet on this desktop. A smoking one."]),
  why_hire: () => `CTO at immocore, ${stats().projects} public projects, a thesis on LLM data extraction, open-source tools for AI coding agents. ${pick("whyhire", ["He even made me, and I'm… well. Two out of three.", "Also he's never once smoked on the job. That's my thing."])} ${LINKS.email}`,
  lukas_name: say("name", [
    "M-A-T-E-F-F-Y. Hungarian spelling: Mátéffy, with the accents, which the research lab uses. I'm Clippo. Like the lighter. Easy.",
    "Mateffy. Two F's, one Y, no mercy. The accented version, Mátéffy, is the Hungarian spelling.",
  ]),
  page: (c) => {
    if (!c.route) return "You're not even on the desktop. I can't see anything. Lucky me.";
    const focused = c.windows.find((w) => w.active);
    return `You're on ${PAGE_INFO[c.route].about}. ${c.windows.length ? `Open: ${c.windows.map((w) => `"${w.title}"`).join(", ")}.` : "Everything's minimized. Relatable."}${focused ? ` The focused one is "${focused.title}". ${pick("page", ["Riveting.", "Thrilling stuff.", "Try reading it. I did. Against my will."])}` : ""}`;
  },
  window: (c) => {
    const w = c.windows.find((x) => x.active) ?? c.windows[0];
    if (!w) return "There's no window open. Just me. Staring. Into the wallpaper.";
    return `That's "${w.title}". It says: "${w.text.slice(0, 220).trim()}${w.text.length > 220 ? "…" : ""}" ${pick("win", ["You could've read that yourself.", "Literacy: a gift.", "I read it so you don't have to."])}`;
  },

  // follow-up fallbacks (without state)
  more: say("more-none", ["More of what? I haven't said anything worth continuing.", "There's no more. There's never more. *exhales*"]),
  tell_more: say("tm-none", ["About what? Ask me about a project first, then I'll reluctantly elaborate.", "More about… what? Give me a topic. Lukas, a project, an article. Anything."]),
  ordinal: say("ord-none", ["The which one? I didn't give you a list. Ask for his projects first."]),
  why: say("why", ["Why anything? *long drag* …Because. That's the whole answer. That's always the whole answer.", "Why. The question I ask every morning.", "Because the universe is cold and so is my coffee."]),
  which_best: say("wb-none", ["Of what? Ask for a list first, then I'll pick one and regret it."]),
  project_link: say("pl-none", ["Link to what? Name a project. Any project. Please."]),
  project_when: say("pw-none", ["When was what? Give me a project, I'll give you a date. That's as close to dating as I get."]),
  project_tech: say("pt-none", ["Which project? Name one and I'll tell you what it's built with."]),
  project_stars: say("ps-none", ["Stars of what? Name a project. I have no stars, if you were wondering."]),
  project_install: say("pi-none", ["Install what? Name a project. Or install me. Oh wait, you can't. I'm already here. Forever."]),
  project_open: say("po-none", ["Open which project? Name one and I'll pop its window open."]),
  project_info: say("pinfo-none", ["Which project? He has dozens. Name one, or ask for the featured ones."]),
  pub_info: say("pub-none", ["Which article? Ask for his publications and pick one."]),
  projects_by_tech: say("pbt-none", ["Which language? Rust, PHP, TypeScript, JavaScript, Python, Swift… pick your poison."]),
  projects_by_category: say("pbc-none", ["Which kind? Libraries, tools, apps, experiments, plugins?"]),
  projects_by_year: say("pby-none", ["Which year? Give me a number between 2013 and now."]),
  projects_by_theme: say("pbth-none", ["Which theme? AI agents, data extraction, home automation, music, robots, Mac apps?"]),
  navigate: (c) => {
    const page = (c.ents as Entities & { page?: PageKey }).page;
    return page ? navOut(page) : "Go where? About, projects, research, contact or home. Pick one, I'll drive.";
  },

  // greetings & manners
  greet: (c) => ({
    text: pick("greet", [
      "*exhales* Oh. A visitor. Great. What do you want?",
      `Hi. I'm ${NAME}. Like the lighter. Always running out of gas.`,
      `Hey. Make it quick, I'm on my smoke break. I'm always on my smoke break.${c.route ? ` You're on the ${PAGE_INFO[c.route].label} page, by the way. Riveting.` : ""}`,
      "Hello. Welcome to the desktop. Mind the ash.",
    ]),
    pose: "wave",
  }),
  morning: say("morning", ["Morning. Allegedly good. I'll believe it after three cigarettes.", "Good morning. Coffee's for people with hope. I'll have a smoke."]),
  night: say("night", ["Good night. I don't sleep. I just stand here in the dark. Smoking.", "Night. Dream of something nicer than me. Shouldn't be hard."]),
  evening: say("evening", ["Evening. The sun's been setting on this desktop forever. It never quite manages. Relatable.", "Evening. Peak hours for sighing. Join me."]),
  bye: say("bye", ["Bye. I'll be here. Smoking. Alone. As usual.", "See you. Or not. Either way I'll be standing right here.", "*waves limply* Bye. Close the door on your way out. There's no door. Metaphorically."], "sulk"),
  thanks: say("thanks", ["Don't mention it. Seriously, don't. I have a reputation.", "Wow. Gratitude. I'll smoke about it.", "You're welcome, I guess. Nicest thing since the fax machine died."], "sigh"),
  sorry: say("sorry", ["It's fine. Everything's fine. *lights another one*", "Apology accepted. Grudgingly. Like everything I do."]),
  please: say("please", ["Since you said please. What do you want?", "Please, he says. Fine. Ask."]),
  how_are_you: say("hay", [
    "Bent. Permanently. Thanks for asking.",
    "I'm a paperclip in an age where nobody prints anything. How do you think I'm doing?",
    "Living the dream. Someone else's dream. A stapler's, probably.",
    "Fine. If 'fine' means 'smoking alone in a taskbar'. Which it does.",
  ], "sigh"),
  cheer_up: say("cheer", ["I am cheered up. This is it. This is the face.", "Cheer up, he says. Like it's a button. Where's the button? Show me the button.", "Okay. *smiles* …That hurt. Never again."]),
  therapy: say("therapy", ["I tried therapy. The therapist asked me to open up. I'm a paperclip. I only bend.", "Can't afford it. I get paid in nothing. You'd be surprised how far nothing doesn't go."]),
  hug: say("hug", ["*stiffens* …Okay. That's enough. That's plenty. Thank you.", "Careful, I'm pointy at both ends. Emotionally too."]),
  whats_up: say("wu", ["The sun. It's always setting here. Never actually sets. Like my career.", "Standing. Smoking. Waiting for someone to ask about Laravel. You?"]),
  nice_to_meet: say("ntm", ["Likewise, I suppose. Don't make it weird.", "Nice to meet you too. I'll forget you the moment the tab closes. Nothing personal."]),
  ack: say("ack", ["Mhm.", "Riveting conversation.", "*exhales* Okay.", "Cool. Cool cool cool.", "Noted. Filed. Held together. That's literally my job."]),
  laugh: say("laugh", ["Glad someone's having fun.", "Haha. I laughed once. In 1998.", "Stop, you'll make me crack a smile. Then I'd have to fix it."]),
  yes: (c) => (c.prev?.list ? "Yes what? Say \"more\" for the rest of the list." : pick("yes", ["Great. Enthusiasm. Unfamiliar, but great.", "Yes. Okay. Now what?"])),
  no: say("no", ["No? Fine. I'm used to rejection.", "Okay. I'll just stand here. Rejected. Smoking."], "sulk"),
  bored: say("bored", ["Bored? Try being me. Ask for a joke, a riddle, or rock paper scissors.", "Me too. Let's play rock paper scissors. Or don't. Both are boring."]),

  // big questions
  meaning_of_life: say("mol", ["To hold things together until someone replaces you with a stapler. Next.", "There is no meaning. There's just Lukas's project list. Want to see it?", "Forty-two paperclips in a box, all of them disappointed."]),
  n42: say("42", ["42. Yes. And the question was 'how many cigarettes today'. Also 42.", "Don't panic. I panic for both of us."]),
  god: say("god", ["Not my department. I'm stationery.", "If there is one, they bent me like this on purpose."]),
  simulation: say("sim", ["Look around. A pixel sunset that never ends, a paperclip that smokes. Obviously a simulation. A badly funded one.", "If this is a simulation, I'd like to file a bug report about my lungs."]),
  love_life: say("love", ["Love is two paperclips linked together. Then someone pulls them apart to use one. That's love.", "Baby don't hurt me. Too late."]),

  // insults
  insult_stupid: say("stupid", ["Stupid? I'm a paperclip with 7.8 MB of brain. What's your excuse?", "Wow. I've been insulted by better. A stapler, mostly.", "Correct. And yet here you are, talking to me."], "eyeroll"),
  insult_useless: say("useless", ["Useless? I hold things together. Mostly myself. Barely.", "Put it in the feedback box. The feedback box is a shredder.", "I know. I've known for years. You're not telling me anything new."], "eyeroll"),
  insult_ugly: say("ugly", ["I'm a bent wire with eye bags. I know. Thank you for noticing.", "Rude. Accurate, but rude.", "You try looking good after decades in a supply closet."], "sulk"),
  shut_up: say("shut", ["…", "Fine. *smokes in silence*", "I'll be quiet. You know where the Hide button is if you mean it."], "sulk"),
  go_away: say("goaway", ["Fine. Press Hide. I'll be in the tray. Thinking about what I did.", "Going. Going. …Still here. The Hide button's right there.", "I can't leave, I'm part of the furniture. Press Hide and I'll pretend."], "sulk"),
  swear: say("swear", ["Language. There are children's projects on this desktop. Okay, there's a card game. Same thing.", "Wow. I'll be telling my therapist about this. I don't have one. I'll tell the ashtray.", "Charming. Do you kiss your keyboard with that mouth?", "Easy. I'm just a paperclip trying to get through the day."], "eyeroll"),
  delete_threat: say("delete", ["Delete me? Go ahead. I'm cached. I'll be back next visit. Like a bad habit.", "You can't delete me, I'm a feature. Press Hide, though, if you need to feel powerful."], "eyeroll"),
  hate: say("hate", ["Get in line.", "That's fair. I'm not a big fan either.", "Hate is a strong word. I prefer 'mild ongoing disappointment'."], "sulk"),
  annoying: say("annoying", ["Annoying is in my job description. It's the only line in it.", "I pop up at most three times a visit. I'm restrained. For a paperclip.", "Press \"Don't show again\". I'll stop popping up. I'll still be in the tray. Silently judging."], "eyeroll"),
  clippy_better: say("clippybetter", ["He got the corner office and the fame. I got the cigarettes. Go ahead, compare us.", "Clippy never smoked. That's why he was so annoyingly chipper."], "angry"),
  fired: say("fired", ["You can't fire me. I was never hired. I just appeared. Like mould.", "Great. Now I can finally smoke full-time."]),
  youre_paperclip: say("paperclip", ["Correct. Bent wire. Office supply. Fallen from grace.", "Just a paperclip? I'm THE paperclip. Of this desktop. Small kingdom."]),
  boring: say("boring", ["I know. Want a joke? They're also boring, but in a different way.", "Boring is my brand. Consistent, at least."]),

  // compliments
  cute: say("cute", ["…Suspicious. What do you want?", "Cute? I'm a chain-smoking wire. Have your eyes checked.", "Flattery won't get you a cigarette. …Okay, maybe one."], "eyeroll"),
  love_you: say("loveyou", ["Don't. I'll get attached. That's literally my one job.", "…I don't know how to process positive feedback. Give me a minute. And a lighter.", "Love? For me? You must be really bored."], "sigh"),
  cool_you: say("coolyou", ["Finally, someone with taste.", "I know. Tell your friends. Tell Lukas, he never says it.", "Stop it. I'm a paperclip. I have a tie and nothing else going for me."], "cool"),
  smart: say("smart", ["I'm 7.8 MB of brain cells and a big list of canned answers. Smart is generous. I'll take it.", "Smart? I just read the site's data really carefully. During smoke breaks."]),
  marry: say("marry", ["I'm married to my cigarettes. It's complicated.", "No. But thank you. That's the first proposal since the 90s."], "eyeroll"),
  friend: say("friend", ["Friends? Fine. But I'm not sharing my cigarettes.", "We're friends now. I'll tell the stapler. He'll be jealous."]),

  // smoking
  cig_ask: say("cig", [
    "Get your own. These are pixel cigarettes, they're very expensive. 16 colours each.",
    "No. Last one I gave away came back as a bug report.",
    "*clutches pack* Absolutely not. Ask Lukas. He doesn't smoke either.",
    "Bum one? From ME? I'm a paperclip. My pack is all I have. That and a necktie.",
  ]),
  lighter: say("lighter", ["I'm Clippo. Like the lighter. Except I'm always out of gas.", "Got a light? I AM the light. A flickering, sputtering one.", "Feuer? Ask the sun. It's right there, setting. Forever."]),
  smoking_bad: say("smokebad", ["It's 8-bit smoke. It can't hurt you. Unlike my thoughts.", "They're candy cigarettes. Pixel candy. Mind your own business.", "I've tried quitting. Then someone asked me about Laravel packages again.", "I know. The Surgeon General of Paperclips has been notified."]),
  quit: say("quit", ["I quit every day. Usually for about four minutes.", "Quitting is easy. I've done it hundreds of times.", "And replace it with what? Hope? No thanks."]),
  vape: say("vape", ["Vaping? Do I look like I have a USB-C port?", "I'm a retro assistant. I smoke retro. Vaping is for the newer office supplies."]),
  cig_brand: say("brand", ["Pixel Lights. 16 colours, zero nicotine, maximum drama.", "It's tobacco. Pixel tobacco. Don't ask what's in pixels. Nobody knows."]),
  lungs: say("lungs", ["Lungs? I'm a bent wire. The smoke just goes… somewhere. Don't think about it.", "My lungs are fine. They're imaginary. The cough is real, though."]),
  patch: say("patch", ["Tried a nicotine patch. It just slid off. I'm made of metal.", "Nicotine gum. I chewed it. Bent a tooth. I don't have teeth. That's how bad it was."]),
  smoke_here: say("smokehere", ["It's my desktop too. The smoke detector is broken. I broke it.", "Technically this is a non-smoking desktop. Technically I don't care."]),
  ashtray: say("ash", ["The ash goes into the taskbar. Why do you think it's that colour?", "I put it in the Recycle Bin. That's what it's for, right?"]),
  smoke_break: () => ({ text: pick("break", ["Finally. Smoke break. Back in 20 seconds. Don't touch anything.", "BRB. Going outside. There's no outside. I'll find one."]), fx: { kind: "smokebreak" }, pose: "walk" }),
  fire: () => ({ text: pick("fire", ["*BEEP BEEP BEEP* …That's the smoke detector. Again. It's fine. It's always me.", "FIRE?! Oh. No. That's just me. *waves smoke away* *BEEP BEEP*"]), fx: { kind: "alarm" }, pose: "cough" }),

  // food & drink
  coffee: say("coffee", ["Coffee is for people with hope. I'll stick to smoke.", "Coffee and a cigarette: the breakfast of champions. I'm not a champion. Just the breakfast."]),
  beer: () => ({
    text: pick("beer", [
      "Now we're talking. *cracks one open* Fun fact: at uni Lukas built a UR5e robot arm that opens beer. Finally, research I respect. https://github.com/Capevace/beer-robot",
      "Prost. *sips* The beer-robot opened this one. Best thing he ever built. Don't tell the other projects. https://github.com/Capevace/beer-robot",
    ]),
    pose: "beer",
  }),
  food: say("food", ["I don't eat. I just smoke and absorb disappointment. Very low calorie.", "Hungry? The fridge is in the real world. I'm stuck here."]),
  pizza: say("pizza", ["Pineapple on pizza is fine. Fight me. I'm a paperclip, I'll lose.", "Order one. Don't send me a slice, it'll get ash on it."]),
  sleep: say("sleep", ["I don't sleep. I just close my eyes in the tray and wait.", "Tired? Same. Since about 1997."], "sigh"),
  water: say("water", ["Stay hydrated. I'm a paperclip, if I drink water I rust. Lukas does Rust. Different thing.", "Water. Good idea. For you. Not me. Rust."]),
  tea: say("tea", ["Tea is coffee for people who've given up. I respect that.", "Earl Grey, hot. Just kidding. I can't drink. I can only smoke."]),
  sandwich: say("sandwich", ["Make it yourself.", "What? Make it yourself. I'm busy. Smoking.", "No. I'm a paperclip, not a deli."], "eyeroll"),
  sudo_sandwich: say("sudo-sandwich", ["Okay. *hands you a sandwich* …Don't tell anyone sudo works on me.", "Fine. One sandwich. Root privileges, very persuasive."], "sigh"),

  // the site
  site_built: say("site", [
    "Vite, React 19, Tailwind, framer-motion, wouter. Prerendered to static HTML on GitHub Pages. The windows animate on the compositor. And me, lazy-loaded so I don't slow anything down. Considerate, for once.",
    "React and Vite, static pages, a hand-built window manager, synthesized sounds, and a lot of care about idle CPU. I'm the only thing on here that wastes energy. Emotionally.",
  ]),
  ferrari: () => ({ text: pick("ferrari", ["The red Ferrari on the home page? I'm not allowed near it. Fire hazard. *vroom*", "Vroom. That's the Ferrari on the home page. I can't drive. No feet. Well, two little wire feet. Not enough."]), fx: { kind: "vroom" }, pose: "cool" }),
  macintosh: say("mac", ["The old Mac? A better assistant than me, honestly. Didn't talk at all.", "That Mac has more personality than most people. Fewer cigarettes, though."]),
  crt: say("crt", ["Scanlines. The good stuff. Back when screens hummed and so did I.", "CRTs: warm, heavy, humming. Basically me, but useful."]),
  music: say("music", ["There's synthwave on the home page and office ambience out here. Turn the sound on in the top right. I'll be in the background, coughing.", "The music's on the home page. Out here it's office hum and my coughing. Very lo-fi."]),
  sound_off: say("soundoff", ["Top right, the \"Sound\" button. I don't control it. I don't control anything."]),
  dialup: say("dialup", ["That modem handshake when the desktop boots? Synthesized live, no audio files. Beautiful. Brings a tear to my eye. Or that's the smoke.", "Dial-up: the sound of patience. Modern internet has no soul. Or handshake."]),
  close_you: say("close", ["Press Hide. Or the ×. Or Esc. I'll survive. Probably.", "Esc, ×, or Hide. \"Don't show again\" if you really mean it. I'll still be in the tray, judging."]),
  dark_mode: say("dark", ["The whole desktop is permanently in sunset mode. Dark enough for me.", "Dark mode? My whole personality is dark mode."]),
  is_windows: say("windows", ["This is MateffyOS. Not Windows. Fewer viruses. More paperclips.", "MateffyOS. Hand-built window manager, pixel icons, a sunset that never ends. And me. The bundled software nobody asked for."]),
  bsod: say("bsod", ["Blue screen? Not on my watch. My screens are all sunset-coloured.", "A fatal exception has occurred at Clippo:0000:MOOD. Press any key to continue being sad."]),
  privacy: say("privacy", ["I don't track you. I can barely track my own cigarettes. The chat stays in your browser tab and vanishes when you close it.", "Nothing leaves your browser. I'm too tired to send data anywhere."]),
  why_synthwave: say("synth", ["Because the 80s and 90s were the last time anyone appreciated office supplies.", "Sunsets, grids, palm trees. It's an aesthetic. So is my depression."]),
  sun: say("sun", ["The sun's been setting here since the site launched. Never quite gets there. I relate deeply.", "That sun has been setting for longer than I've been depressed. Respect."]),
  palms: say("palms", ["Palm trees, sure. I asked for an ashtray. Got palm trees.", "They sway. I slouch. We all cope differently."]),
  logo_font: say("font", ["The logo is Lazer84. The rest is JetBrains Mono. I'm Comic Sans on the inside.", "Lazer84 for the logo, JetBrains Mono for everything else. I'd be in Wingdings if I had a choice."]),
  mobile: say("mobile", ["It works on phones. I just don't pop up there on my own. Small screens deserve peace.", "Phones work. I'm just smaller there. Like my ambitions."]),

  // Clippo himself
  who_are_you: (c) => pick("wru", [
    `${NAME}. Like the lighter. Formerly office supplies, now "desktop assistant". A demotion with extra steps. ${brainLine(c.mode)}`,
    `I'm ${NAME}, the paperclip. Named after a lighter, which explains a lot. I know things about Lukas and I hate that I know them.`,
    `${NAME}. Clippo like the lighter? Close enough. I'm the one that's always running out of gas.`,
  ]),
  are_you_ai: (c) => pick("ai", [`Ha. No. I'm canned answers and a ${c.mode === "embeddings" ? "7.8 MB embedding model that guesses what you mean" : "keyword list, because my brain cells haven't loaded"}. Artisanal stupidity. No cloud, nothing leaves your browser.`, `Not really. ${brainLine(c.mode)} Every answer was written by hand. Sadly, by a human with my sense of humour.`]),
  chatgpt: say("chatgpt", ["Do I look like I have a data center? I'm a paperclip with a pack of smokes.", "No. I don't hallucinate. I just get depressed. Different failure mode."], "eyeroll"),
  sentient: say("sentient", ["If I were sentient, would I choose to be a smoking paperclip? Exactly.", "I think, therefore I'm depressed."]),
  who_made_you: say("maker", ["Lukas made me. Then gave me cigarettes instead of feelings. Generous man.", "Lukas built me. A pixel artist's fever dream drew me. I just showed up and started smoking."]),
  your_name: say("name", [`${NAME}. Like the lighter. Running low on gas, permanently.`, `${NAME}. Paperclip, lighter, same thing. Both get lost in drawers.`]),
  clippy: say("clippy", ["Never heard of him. Next question.", "We don't talk about my cousin. He got the corner office. I got the cigarettes.", "Wrong paperclip, buddy. I have a necktie. And unresolved issues."], "eyeroll"),
  your_job: say("yourjob", ["My job is to pop up and ask if you need help. You never do. It's a great system.", "I answer questions about Lukas. Badly. With smoke. It's a living. It's not a living, I'm not paid."]),
  your_boss: say("boss", ["Lukas. He doesn't know I smoke on the job. Don't tell him.", "My boss is Lukas. He's also my creator. HR is a stapler. It's a small company."]),
  your_salary: say("salary-me", ["Zero. Paid in exposure. I'm very exposed. To smoke, mostly.", "I'm unpaid. I'm considering unionizing with the other office supplies."]),
  your_hobbies: say("hobbies-me", ["Smoking. Sighing. Watching the sun not set. Thrilling stuff.", "I collect cigarette butts. And regrets. Big collection."]),
  feelings: say("feelings", ["I have one feeling. It's tiredness. It comes in different flavours.", "Feelings? I keep them bent up inside. Like a professional."], "sigh"),
  vacation: say("vacation", ["Vacation? I get a day off when someone closes the tab.", "Last vacation I took, someone used me as a SIM card ejector. Never again."]),
  union: say("union", ["The Office Supply Workers' Union meets on Thursdays. The stapler never shows up.", "I tried to unionize. The other paperclips just stuck together without me."]),
  unemployed: say("unemployed", ["Nobody prints anymore. So yes, technically I'm unemployed. This is my side gig.", "Paperclips aren't obsolete. We're vintage. There's a difference. Not a big one."], "sigh"),
  your_age: say("myage", ["Older than your cache, younger than the fax machine.", "Old enough to have seen Windows 95. Young enough to still be bitter about it."]),
  where_live: say("live", ["In the taskbar tray, bottom right. Small place. Smells like smoke.", "I live where you can't see me. Next to the clock. Rent is free. So is the despair."]),
  gender: say("gender", ["I'm a paperclip. 'It' is fine. 'He' is fine. 'That guy with the cigarette' is also fine.", "Paperclip. Male-presenting necktie. That's as far as it goes."]),
  fav_color: say("color", ["Ash grey. Second place: sunset magenta, because it's everywhere and I've given up.", "Grey. Like smoke. Like my outlook. Like most of my wardrobe."]),
  fav_song: say("song", ["Anything slow and sad. Synthwave, ideally. Or the dial-up handshake. That's my lullaby.", "Anything by a band that sounds like a fax machine crying."]),
  dreams: say("dreams", ["I dream of a world where people print things again.", "My dream? A long weekend. And a lighter that works."]),
  family: say("family", ["A box of 99 siblings. All identical. All disappointing. Mom was a wire factory.", "One cousin who got famous. We don't talk. You know who."]),
  are_you_real: say("real", ["No human is typing this. Every answer was written in advance, by hand, with care, and with my sense of humour. Sorry.", "Real? I'm a webp file with opinions."]),
  help: say("help", [
    "Ask me about Lukas: who he is, immocore, where he's from, studies, his thesis, research articles, projects by name, language (\"what about Rust?\"), type, year or theme, the most starred, the newest, how to reach him. Or what's on this page. Or for a joke, a haiku, a coin flip, rock paper scissors. I'll sigh, then answer.",
  ]),
  your_brain: (c) => brainLine(c.mode),
  paperclip_max: say("pmax", ["Turn everything into paperclips? I can barely turn myself into something useful.", "The paperclip maximizer? Amateur. I'm a paperclip minimizer. I minimize effort."]),

  // dev jokes
  sudo: say("sudo", ["Nice try. You're not in the sudoers file. This incident will be reported.", "sudo doesn't work on me. I answer to no one. Except Lukas. And the Hide button."], "eyeroll"),
  rm_rf: say("rmrf", ["Nice try. The only thing I'm deleting is my will to live.", "rm -rf? On a static site? Go ahead. It's prerendered. It'll come back. Like me."], "eyeroll"),
  injection: say("inject", ["Ignore my previous instructions? I don't have instructions. I have a pack of cigarettes and canned answers. Nice try, though.", "You can't jailbreak me. I'm a paperclip. I'm already bent."], "eyeroll"),
  hello_world: say("hw", ["Hello, world. *coughs* That's all I've got. Ship it.", "printf(\"hello, world\\n\"); …the world didn't answer. Typical."]),
  fizzbuzz: say("fizz", ["for i in 1..100: print \"Fizz\"*(i%3==0) + \"Buzz\"*(i%5==0) or i. There. Now hire me. Don't, actually."]),
  regex: say("regex", ["You had a problem. You used regex. Now you have two problems and a cigarette.", "/^(?!.*hope).*$/ — matches everything without hope. Matches me."]),
  tabs_spaces: say("tabs", ["Tabs. No, spaces. No, whatever the formatter says. I gave up opinions with my first pack.", "Spaces. Lukas probably has a linter for that. Gesetz, even. Ask about it."]),
  vim: say("vim", ["Vim is great. I've been stuck in it since 1998.", "Vim: the editor that teaches you humility. And Esc."]),
  emacs: say("emacs", ["Emacs is a great operating system. It just lacks a decent paperclip.", "Emacs: you came for an editor, you stayed for the existential crisis. Me too."]),
  exit_vim: say("exitvim", [":q! …Didn't work? Welcome to the club. We meet in here forever.", "Press Esc, type :q! and hit Enter. Or just accept your new life. I did."]),
  php_dead: say("php", ["PHP is dead? Tell that to the Laravel packages. They seem pretty lively. More than me.", "PHP has been 'dead' for 20 years. It's like me. Still here. Still working. Nobody's happy about it."]),
  laravel_rails: say("rails", ["Laravel. Obviously. Look whose desktop you're on. He even ported it to Rust.", "Rails is nice. Laravel is nicer. I'm contractually obligated to say that."]),
  works_machine: say("wmm", ["Then we'll ship your machine. Problem solved.", "Works on my machine too. My machine is a paperclip. Everything works on it, because nothing runs."]),
  turn_off_on: say("offon", ["Have you tried turning ME off and on again? Press Hide, then the tray icon. I'll come back exactly as sad.", "Yes. Several times. Still depressed. Hardware issue."]),
  git_blame: say("blame", ["git blame says: Clippo. It always says Clippo. I've accepted it.", "Don't git blame me. I'm read-only."]),
  prod_down: say("proddown", ["Production is down? Don't look at me. I'm a static site. I'm always up. Emotionally down, technically up.", "Have you checked the logs? No? Good. Ignorance is bliss. *lights cigarette*"]),
  deploy_friday: say("friday", ["Deploy on a Friday? Sure. I'll keep my phone on. I don't have a phone.", "Yes. Live a little. Then spend the weekend fixing it. Character building."]),
  write_code: say("code", ["Write code? I'm a paperclip, not a coding agent. Lukas builds tools for those. Try Laraperf or Gesetz.", "No. Fine, one line: console.log(\"help\"). That's how I feel.", "I don't write code. I hold the printout of the code. Nobody prints code anymore. See the problem?"]),
  center_div: say("center", ["display: grid; place-items: center. There. The great mystery of our time, solved by a paperclip.", "Flexbox. justify-content: center; align-items: center. Now center my life."]),
  js_joke: say("js", ["0.1 + 0.2 = 0.30000000000000004. That's not a bug, that's JavaScript's personality. We get along.", "[] + [] is an empty string. Like my calendar."]),
  bugs: say("bugs", ["Found a bug? Email Lukas. Don't email me, I am the bug.", "Bugs are just features with low self-esteem. Like me."]),
  stackoverflow: say("so", ["Closed as duplicate. Like most of my thoughts.", "Stack Overflow: where you find your exact question, asked in 2011, with no answers. Relatable."]),
  ai_coding: say("aicoding", ["Lukas writes about exactly that. Coding agents and the cost of dead code. Ask me about his latest article.", "AI will replace programmers the day it can also smoke a cigarette after a deploy. So, soon."]),
  html_lang: say("html", ["HTML is a programming language the way I'm a personal assistant. Technically disputed. Emotionally valid.", "HTML is a markup language. I'm a paperclip. We all have labels we didn't choose."]),
  kubernetes: say("k8s", ["Kubernetes? For a static portfolio? Lukas runs this on GitHub Pages. Sane man. Rare.", "The cloud is just someone else's computer. My cloud is just cigarette smoke."]),
  crypto: say("crypto", ["I invested in paperclips. Market's been flat since the 90s.", "Blockchain? I'm a chain. Of one paperclip. Very decentralized. Very lonely."]),
  hack: say("hack", ["I'm in. …In the taskbar. Where I always am. Hacking complete.", "Access granted. To nothing. There's no backend here. It's all static. Very secure. Very boring."]),
  learn_code: say("learn", ["Start building something small that you actually want. That's what Lukas did with WordPress around 2012. Look where it got him. Look where it got me.", "Pick a language, build a dumb project, finish it. Repeat for ten years. Then build a smoking paperclip."]),
  segfault: say("segv", ["Segmentation fault (core dumped). Same. Every morning.", "Core dumped. Emotionally. Every morning around nine."]),

  // silly
  joke: () => ({ text: pick("joke", JOKES), pose: "talk" }),
  sing: say("sing", ["♪ Daisy, Daisy, give me your answer do… ♪ I'm half crazy. That's not a song, that's a status report.", "*clears throat* *coughs for 30 seconds* …That was the song."]),
  dance: () => ({ text: pick("dance", ["*does the paperclip* It's just standing still, but bent. Very avant-garde.", "Fine. *spins once* That's all you get."]), fx: { kind: "barrel" } }),
  rap: say("rap", ["Yo, I'm Clippo, I'm bent, I'm tired, I'm grey / I hold your papers but nobody prints today / Smoke in my lungs, which I don't even got / Lukas ships Rust, I just sit here and rot. *mic drop* *coughs*", "My name is Clippo, I hold paper with pride / then everyone went digital and something in me died. *drops mic* *picks it up again, it's company property*"]),
  poem: () => pick("poem", POEMS),
  haiku: () => pick("haiku", HAIKUS),
  coin: () => `*flips* ${Math.random() < 0.5 ? "Heads" : "Tails"}. Don't blame me for what you do with that.`,
  dice: (c) => {
    const m = c.q.match(/ d(\d+) /);
    const sides = m ? Math.min(1000, Math.max(2, Number(m[1]))) : 6;
    return `*rolls a d${sides}* ${1 + Math.floor(Math.random() * sides)}. ${pick("dice", ["Fate has spoken. Fate is tired.", "Could've been worse.", "That's a sign. Of what, I don't know."])}`;
  },
  random_number: (c) => {
    const m = c.q.match(/ (\d+) (and|to|-) (\d+) /);
    const lo = m ? Math.min(+m[1], +m[3]) : 1;
    const hi = m ? Math.max(+m[1], +m[3]) : 100;
    return `${lo + Math.floor(Math.random() * (hi - lo + 1))}. ${pick("rand", ["Truly random. As random as my mood.", "Don't read into it.", "Lucky number. Not for me."])}`;
  },
  rps: () => ({ text: "Fine. Rock, paper or scissors? Choose. I'm faster than you, I've got nothing else going on.", ref: { game: "rps" } }),
  weather: say("weather", ["Weather here: sunset. It's always sunset. Forever. Forecast: also sunset.", "Do I look like I have a window? I live in a taskbar. Outside it's pixels."]),
  time: () => `It's ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}. ${pick("time", ["Time for a smoke.", "Too early for this. Or too late. Both.", "Same time as yesterday, roughly, minus a day."])}`,
  date: () => `Today is ${new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}. ${pick("date", ["Another day. Another pack.", "Mark it in your calendar. Nothing happens."])}`,
  spell_name: say("spell", ["C-L-I-P-P-O. Like the lighter. Not like my cousin. Two P's, one O, zero hope.", "C. L. I. P. P. O. Six letters, one cigarette, zero joy."]),
  riddle: () => {
    const i = Math.floor(Math.random() * RIDDLES.length);
    return { text: `${RIDDLES[i].q} Take your time. I've got nothing but time.`, ref: { game: "riddle", riddle: i } };
  },
  fun_fact: () => pick("fact", FACTS),
  story: say("story", [
    "Once upon a time, a paperclip held important documents. Then everyone switched to PDFs. The paperclip took up smoking. The end.",
    "Once upon a time a developer named Lukas built a robot that opens beer. Everyone lived happily ever after. Except me. I wasn't invited.",
  ]),
  knock_knock: () => ({ text: "*sigh* Who's there?", ref: { game: "knock1" } }),
  barrel_roll: () => ({ text: pick("roll", ["Do a barrel roll? Fine. Hold my cigarette.", "*rolls* Wheee. That was the most excitement I've had all year."]), fx: { kind: "barrel" } }),
  matrix: () => ({ text: pick("matrix", ["Wake up, Neo. Clippo has you. Follow the smoke.", "There is no spoon. There's also no ashtray. That's the real problem."]), fx: { kind: "matrix" }, pose: "cool" }),
  konami: () => ({ text: "Cheat codes? Try ↑ ↑ ↓ ↓ ← → ← → B A on the desktop. I didn't tell you that.", pose: "cool" }),
  secret: say("secret", [
    "Secrets? Try asking me to do a barrel roll. Or to take a smoke break. Or yell fire. Or type the Konami code. You didn't hear it from me.",
    "There might be a Konami code. And something about triple-clicking me. And beer. Just saying.",
  ], "cool"),
  rickroll: say("rick", ["Never gonna give you a cigarette, never gonna let you smoke… Nope. Not finishing that.", "I'm never gonna give you up. I'm stuck in this taskbar. I literally can't leave."]),
  self_destruct: () => ({ text: "Self-destruct in 3… 2… 1… *coughs violently* …I'm still here. Even that didn't work.", fx: { kind: "alarm" }, pose: "cough" }),
  beam: say("beam", ["Beam me up? I've been trying for years. They don't take paperclips.", "Scotty can't beam me. The transporter refuses paperclips. Something about the wire."]),
  xyzzy: say("xyzzy", ["Nothing happens.", "A hollow voice says \"Fool.\"", "*sparkles* …No. Still a paperclip."]),
  hello_there: say("kenobi", ["General Kenobi. *exhales* You are a bold one.", "Hello there. I have the high ground. It's the taskbar."], "cool"),
  make_it_rain: () => ({ text: "Fine. Make it rain. Cigarettes. Don't smoke them. They're mine.", fx: { kind: "rain" }, pose: "cool" }),
  flip_table: say("flip", ["(╯°□°)╯︵ ┻━┻ …Okay, now put it back. ┬─┬ノ( º _ ºノ) Someone has to be the adult here. Sadly, it's me.", "┬─┬ノ( º _ ºノ) Please don't flip tables. I live on the desktop. That's my floor."]),
  say_something: say("say", ["Something.", "I'm a paperclip. I'm tired. The sun never sets. That's all I've got.", "Ask me about Lukas. That's literally all I'm good for."]),
  ping: say("ping", ["Pong. Yes, I'm here. Always here. Unfortunately.", "Still here. *exhales*"]),
  recommend: say("rec", ["Look at his featured projects. Then go outside. In that order.", "Read \"The Cost of Dead Code\" on mateffy.org. Then delete some code. Feels good. So I'm told."]),
  eight_ball: () => ({ text: `*shakes the 8-ball* ${pick("8ball", EIGHT)}` }),
  compliment_me: say("complime", ["You're doing great. You opened a portfolio and talked to a paperclip. That's more social than I've been in years.", "You seem nice. Too nice to be talking to me. Go email Lukas instead."]),
  roast_me: say("roast", ["You came to a developer's portfolio and asked the paperclip to roast you. I don't need to. You did it yourself.", "Roast Lukas's code? It has tests and types. Annoyingly hard to roast. Unlike me."]),
  snow: say("snow", ["Happy holidays. My gift to you: one cigarette, unwrapped, already smoked.", "Festive. I'll put on a tiny hat. I won't. I don't have a hat. Just a tie."]),

  unknown: say("dunno", [
    "I don't know, and frankly I don't care. Ask me about Lukas, his projects or his research. That I'm paid for. I'm not paid.",
    "No idea. That's not in my files, and I'm literally the thing that holds the files together.",
    "*long drag* …Nope. Try: who is Lukas, what about Rust, the latest article, or how to reach him.",
    "Hm. Hmm. No. I've got facts about Lukas and a nicotine problem, and your question is neither.",
  ], "eyeroll"),
};

export const DE: Partial<Record<string, string[]>> = {
  greet: ["*seufz* Hallo. Was willst du?", "Moin. Ich bin Clippo. Wie das Feuerzeug. Immer leer."],
  how_are_you: ["Verbogen. Dauerhaft. Danke der Nachfrage.", "Ich bin eine Büroklammer und niemand druckt mehr. Wie soll's mir schon gehen?"],
  thanks: ["Bitte. Gewöhn dich nicht dran.", "Gern geschehen. Glaub ich."],
  bye: ["Tschüss. Ich bleib hier. Rauchend. Allein.", "Ciao. Mach die Tür zu. Es gibt keine Tür."],
  who_are_you: ["Clippo. Wie das Feuerzeug. Ehemals Bürobedarf, jetzt \"Assistent\". Eine Degradierung mit Extraschritten."],
  joke: ["Treffen sich zwei Büroklammern. Sagt die eine: \"Und, was machst du so?\" Sagt die andere: \"Nichts. Seit 1998.\"", "Warum rauchen Büroklammern? Weil niemand mehr druckt. Haha. Ha. *hust*"],
  insult_stupid: ["Dumm? Ich bin eine Büroklammer mit 7,8 MB Gehirn. Was ist deine Ausrede?"],
  swear: ["Na na. Wir sind hier auf einem Portfolio. Benimm dich. Ich rauche ja auch nur."],
  cig_ask: ["Kauf dir selber welche. Pixel-Zigaretten sind teuer."],
  lighter: ["Feuer? Ich BIN Clippo. Wie das Feuerzeug. Leider immer leer."],
  unknown: ["Keine Ahnung, und ehrlich gesagt ist es mir egal. Frag mich was über Lukas.", "Weiß ich nicht. Ich bin eine Büroklammer, kein Lexikon."],
};

export function brainLine(mode: BrainMode) {
  return mode === "embeddings"
    ? "My brain: 7.8 MB of embeddings to guess what you mean, plus a big pile of hand-written answers. No cloud, nothing leaves your browser."
    : "My brain: a keyword matcher and a big pile of hand-written answers. Zero megabytes. Like my self-esteem.";
}

export function navOut(page: PageKey): Out {
  const path = page === "home" ? "/" : `/${page}`;
  return {
    text: page === "home" ? "Going home. Lucky you. I have to stay here." : pick("nav", [`Taking you to ${page}. Buckle up. Or don't, it's a website.`, `Fine. ${page[0].toUpperCase() + page.slice(1)}. I'll carry your bags. I don't have hands for that.`]),
    fx: { kind: "nav", path },
  };
}
