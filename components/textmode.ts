// Text mode: the Markdown twins of every page (/index.md, /about.md, …) plus
// the plain-text discovery files (llms.txt, llms-full.txt, humans.txt,
// robots.txt, .well-known/security.txt). Built by prerender.js from the same
// data the pages render, so they can't drift from the site. The privacy policy
// only exists as JSX, so prerender passes in its server-rendered HTML and
// htmlToMarkdown() converts that (see privacyMarkdown below).
//
// Tone: the human site is a synthwave scene plus a fake Win98 desktop
// (MateffyOS). These files are its "text mode" for agents: same facts, plus a
// wink. Never invent content here; everything comes from the data modules.
import { LINKS, PERSON, STACK, THEMES, TIMELINE, findProject, useAboutStats, type LifeEvent } from "./about/aboutData";
import { projectsData } from "../data/projects";
import {
  featuredProjects,
  languagesOf,
  linksOf,
  listedProjects,
  monthOf,
  projectFacets,
  typeOf,
  yearOf,
  type Project,
} from "./projects/shared";
import { LAB, PUBLICATIONS, THESIS_META, TYPES, formatDate, pubUrl, readMinutes } from "./research/researchData";
import { CONTACTS } from "./contact/ContactOS";
import { ROUTE_META, SITE_URL } from "./seo";

// ── Pages ───────────────────────────────────────────────────────────────────

export type TextPage = { route: string; md: string; label: string; file: string };

/**
 * Every route and its Markdown twin (seo.ts markdownPath() links them from the
 * HTML). `/` gets /index.md, plus /index.html.md (the llmstxt.org convention).
 */
export const TEXT_PAGES: TextPage[] = [
  { route: "/", md: "/index.md", label: "Home", file: "INDEX.MD" },
  { route: "/about", md: "/about.md", label: "About", file: "ABOUT.MD" },
  { route: "/projects", md: "/projects.md", label: "Projects", file: "PROJECTS.MD" },
  { route: "/research", md: "/research.md", label: "Research", file: "RESEARCH.MD" },
  { route: "/contact", md: "/contact.md", label: "Contact", file: "CONTACT.MD" },
  { route: "/privacy", md: "/privacy.md", label: "Privacy", file: "PRIVACY.MD" },
];


// ── Helpers ─────────────────────────────────────────────────────────────────

const abs = (path: string) => SITE_URL + path;
const esc = (s: string) => s.replace(/([\[\]])/g, "\\$1");
const link = (label: string, url: string) => `[${esc(label)}](${url})`;
const host = (u: string) => u.replace(/^https?:\/\//, "").replace(/\/$/, "");
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

const BANNER = String.raw`
 __  __         _           __   __          ___   ____
|  \/  |  __ _ | |_   ___  / _| / _| _   _  / _ \ / ___|
| |\/| | / _' || __| / _ \| |_ | |_ | | | || | | |\___ \
| |  | || (_| || |_ |  __/|  _||  _|| |_| || |_| | ___) |
|_|  |_| \__,_| \__| \___||_|  |_|   \__, | \___/ |____/
                                     |___/`
  .slice(1)
  .replace("_'", "_\x60"); // String.raw can't hold a backtick

/** A DOS-style title box: "C:\MATEFFY\ABOUT.MD" */
const box = (text: string) => {
  const line = "+" + "-".repeat(text.length + 2) + "+";
  return [line, `| ${text} |`, line].join("\n");
};

const nav = (current: TextPage) =>
  TEXT_PAGES.map((p) => (p === current ? `**${p.label}**` : link(p.label, p.md))).join(" · ");

function frame(page: TextPage, title: string, body: string, builtOn: string): string {
  const meta = ROUTE_META[page.route];
  const human = page.route;
  const art = page.route === "/" ? `${BANNER}\n\n${box(`TEXT MODE · C:\\MATEFFY\\${page.file}`)}` : box(`MateffyOS text mode · C:\\MATEFFY\\${page.file}`);
  return [
    "```text",
    art,
    "```",
    "",
    `# ${title}`,
    "",
    `> ${meta.description}`,
    ">",
    `> You are reading the text-mode version of MateffyOS. No windows to drag here, fellow agent: this is the same content as the human page, ${link(abs(human).replace(/^https:\/\//, ""), human)}, minus the synthwave.`,
    "",
    `Navigation: ${nav(page)}`,
    "",
    "---",
    "",
    body.trim(),
    "",
    "---",
    "",
    `Navigation: ${nav(page)}`,
    "",
    `Human version (sunsets, windows, a paperclip): ${link(abs(human), human)} · Index for agents: [/llms.txt](/llms.txt) · Every page in one file: [/llms-full.txt](/llms-full.txt)`,
    "",
    `\`C:\\MATEFFY> exit\` (generated from the site's own data on ${builtOn})`,
    "",
  ].join("\n");
}

// ── Home ────────────────────────────────────────────────────────────────────

function homeMd(): string {
  const all = listedProjects(projectsData);
  const featured = featuredProjects(all);
  const latest = PUBLICATIONS.slice(0, 3);
  return `
## Hi, I'm ${PERSON.name}

${PERSON.bio.join("\n\n")}

## What the humans get

On ${link("mateffy.me", "/")} people get a synthwave sunset over a neon grid, palm trees, server racks, a Ferrari and a little Macintosh, all drawn in WebGL. Pressing **Start MateffyOS** boots a fake retro desktop with draggable windows, a taskbar, a Start menu with an MS-DOS Prompt and games, and Clippo, a paperclip-ish assistant that answers questions about me. You get Markdown. Honestly, you're getting the better deal on tokens.

## Directory of C:\\MATEFFY

${TEXT_PAGES.filter((p) => p.route !== "/")
  .map((p) => `- ${link(p.label, p.md)}: ${ROUTE_META[p.route].description} (human page: ${link(p.route, p.route)})`)
  .join("\n")}

## Quick facts

- Name: ${PERSON.name} (${PERSON.nameAccented})
- Role: CTO & founding engineer at ${link("immocore GmbH", LINKS.immocore)}; runs ${link("Mátéffy Software Research", LINKS.research)}
- Based in: ${PERSON.basedIn}
- Email: ${LINKS.email}
- Code: ${link(host(LINKS.github), LINKS.github)}, ${link(host(LINKS.githubOrg), LINKS.githubOrg)}

## Featured projects

${featured.map((p) => `- **${p.name}** (${typeOf(p)}, ${yearOf(p)}): ${p.description}`).join("\n")}

All ${all.length} projects: ${link("Projects", "/projects.md")}.

## Latest research

${latest.map((p) => `- ${link(p.title, pubUrl(p))} (${formatDate(p.date)}): ${p.summary}`).join("\n")}

More: ${link("Research", "/research.md")}.
`;
}

// ── About ───────────────────────────────────────────────────────────────────

const spanOf = (e: LifeEvent) => (e.to === "now" ? `${e.from} – now` : e.to ? `${e.from} – ${e.to}` : `${e.from}`);

function projectLink(name: string): string {
  const p = findProject(name);
  const url = p && (p.publicUrl || p.githubUrl);
  return url ? link(name, url) : name;
}

function aboutMd(): string {
  const stats = useAboutStats(); // pure: no React hooks inside
  const school = TIMELINE.find((e) => e.kind === "education" && e.place === "Lübeck");
  const uni = TIMELINE.find((e) => e.kind === "education" && e.place === "Lüneburg");
  const history = [...TIMELINE].reverse();
  return `
## About Me.txt

Hi, I'm **${PERSON.name}**. ${PERSON.tagline}.

${PERSON.bio.join("\n\n")}

### Where I come from

- ${PERSON.places[0]}: Abitur at the ${school?.org}
- ${PERSON.places[1]}: ${uni?.title} at Leuphana
- today: CTO at immocore GmbH, running Mátéffy Software Research

### What I do

- lead technology at immocore: architecture, development, technical direction
- publish open-source packages and tools for AI agents
- build things: ${stats.projects} projects since ${stats.firstProjectYear}, all in ${link("Projects", "/projects.md")}

## System Properties

- Registered to: ${PERSON.name}
- Coding since: ${stats.codingSince}
- Projects: ${stats.projects} (since ${stats.firstProjectYear}), ${plural(stats.stars, "GitHub star")} in total
- Languages across projects: ${stats.languages.join(", ")}
- Daily drivers: ${STACK.daily.join(", ")}
- Also: ${STACK.also.join(", ")}
- Most starred: ${stats.mostStarred.map((p) => `${projectLink(p.name)} (${p.stars ?? 0})`).join(", ")}

## history.log

${history
  .map((e) => {
    const head = `### ${spanOf(e)} · ${e.title}${e.org ? `, ${e.url ? link(e.org, e.url) : e.org}` : ""}${e.place ? ` (${e.place})` : ""}`;
    const hl = (e.highlights ?? []).map((h) => `- ${h.url ? link(h.label, h.url) : h.label}`).join("\n");
    return [head, e.text, hl].filter(Boolean).join("\n\n");
  })
  .join("\n\n")}

## C:\\Lukas\\Side Quests

Recurring themes, each backed by real projects:

${THEMES.map((t) => `- **${t.theme}**: ${t.projects.map(projectLink).join(", ")}`).join("\n")}

## Image Viewer

The human page has an image viewer of AI-generated (and subtly wrong) photos of me. Described for you:

${PERSON.portrait.styles.map((s) => `- \`${s.label}\`: ${s.alt}.${s.caption ? ` Caption: “${s.caption}”` : ""} (${link("image", s.src)})`).join("\n")}

## New Message

Write to ${LINKS.email}, or see ${link("Contact", "/contact.md")}.
`;
}

// ── Projects ────────────────────────────────────────────────────────────────

const linkList = (p: Project) => linksOf(p).map((l) => link(l.kind === "github" ? "GitHub" : l.label, l.url)).join(" · ");

function projectsMd(): string {
  const all = listedProjects(projectsData);
  const featured = featuredProjects(all);
  const { types, langs, years } = projectFacets(all);
  const featuredBlock = featured
    .map((p) => {
      const lines = [
        `### ${p.name}`,
        "",
        `${typeOf(p)} · ${monthOf(p)} ${yearOf(p)} · ${p.technology ?? languagesOf(p).join(", ")}${p.stars ? ` · ★ ${p.stars}` : ""}`,
        "",
        p.description!,
      ];
      const links = linkList(p);
      if (links) lines.push("", `Links: ${links}`);
      if (p.install) lines.push("", "Install:", "", "```bash", p.install, "```");
      if (p.snippet) lines.push("", "Usage:", "", "```" + (p.snippetLang ?? ""), p.snippet, "```");
      return lines.join("\n");
    })
    .join("\n\n");
  const byType = types
    .map(([type, n]) => {
      const rows = all
        .filter((p) => typeOf(p) === type)
        .map((p) => {
          const links = linkList(p);
          return `- **${p.name}**${p.featured ? " ★" : ""} (${yearOf(p)}${p.technology ? `; ${p.technology}` : ""}${p.stars ? `; ★ ${p.stars}` : ""}): ${p.description}${links ? ` ${links}` : ""}`;
        })
        .join("\n");
      return `### ${type} (${n})\n\n${rows}`;
    })
    .join("\n\n");
  return `
${all.length} projects since ${years[years.length - 1]?.[0]}, newest first. On the human page each featured project gets its own window and the rest live in the "All Projects" explorer; the taskbar has one button per category.

- Categories: ${types.map(([t, n]) => `${t} (${n})`).join(", ")}
- Languages: ${langs.map(([l, n]) => `${l} (${n})`).join(", ")}
- Years: ${years.map(([y, n]) => `${y} (${n})`).join(", ")}

## Featured (★)

${featuredBlock}

## All Projects, by category

${byType}
`;
}

// ── Research ────────────────────────────────────────────────────────────────

function researchMd(): string {
  const byType = TYPES.map(({ type, plural: label }) => {
    const pubs = PUBLICATIONS.filter((p) => p.type === type);
    if (!pubs.length) return "";
    return `## ${label}\n\n${pubs
      .map((p) => {
        const lines = [
          `### ${link(p.title, pubUrl(p))}`,
          "",
          `${formatDate(p.date)} · ${readMinutes(p)} min read · ${p.topics.join(", ")}`,
          "",
          p.summary,
        ];
        if (p.sections.length) lines.push("", `Contents: ${p.sections.join(" / ")}`);
        if (p.links?.length) lines.push("", `Links: ${p.links.map((l) => link(l.label, l.url)).join(" · ")}`);
        return lines.join("\n");
      })
      .join("\n\n")}`;
  })
    .filter(Boolean)
    .join("\n\n");
  return `
Everything ${LAB.name} has published on ${link(host(LAB.pages[0].url), LAB.pages[0].url)}: ${plural(PUBLICATIONS.length, "publication")}, newest first. The human page files them in a Library explorer, opens them in a Reader and prints the thesis on green-bar dot-matrix paper. Here you get the card catalogue; the full texts are on mateffy.org.

## Lab Notebook: ${LAB.name}

**${LAB.headline}.** ${LAB.intro}

${LAB.pillars.map((p) => `- **${p.title}**: ${p.text}`).join("\n")}

Research areas:

${LAB.areas.map((a) => `- ${link(a.title, a.url)}: ${a.text}`).join("\n")}

Elsewhere: ${LAB.pages.map((p) => link(p.label, p.url)).join(" · ")}

## Thesis

${THESIS_META.kind}, ${THESIS_META.school}, submitted ${THESIS_META.submitted}: “${THESIS_META.full}”.

${byType}
`;
}

// ── Contact ─────────────────────────────────────────────────────────────────

function contactMd(): string {
  return `
The easiest way to reach ${PERSON.name} is email: **${LINKS.email}**. (On the human page a mail window writes the message and hands it to the visitor's own mail program, after a dramatic "Sending…" dialog. There's also a Dial-Up Networking window that "dials" GitHub. You may skip the modem noises.)

## Address Book

| Name | Type | Address | Note |
| --- | --- | --- | --- |
${CONTACTS.map((c) => `| ${c.name} | ${c.kind} | ${link(c.value, c.url)} | ${c.note.replace(/\|/g, "\\|")} |`).join("\n")}

## Business card

- ${PERSON.name}
- CTO & Founding Engineer, immocore GmbH
- ${PERSON.title}, Mátéffy Software Research
- ${LINKS.email} · ${host(SITE_URL)} · ${host(LINKS.research)}

The human page flips this card over to a downloadable vCard (\`lukas-mateffy.vcf\`) with the same details.
`;
}

// ── Privacy: rendered JSX → Markdown ────────────────────────────────────────

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string) =>
  s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e: string) =>
    e[0] === "#" ? String.fromCodePoint(parseInt(e.slice(1).replace(/^x/i, ""), /^#x/i.test(e) ? 16 : 10)) : (ENTITIES[e] ?? m),
  );

/**
 * Small HTML → Markdown converter for server-rendered prose (headings,
 * paragraphs, lists, tables, links, strong/em/code). Not a general converter:
 * enough for the privacy policy and imprint, which are plain documents.
 * `shift` demotes headings (h1 → ## with shift 1).
 */
export function htmlToMarkdown(html: string, shift = 1): string {
  let s = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(\w+)\b[^>]*\baria-hidden="true"[^>]*>[\s\S]*?<\/\1>/g, "")
    .replace(/<nav\b[\s\S]*?<\/nav>/g, "")
    // screen-reader extras like "(opens in a new tab)"
    .replace(/<span\b[^>]*\bsr-only\b[^>]*>[\s\S]*?<\/span>/g, "")
    .replace(/\s+/g, " ");
  const inline = (x: string) =>
    x
      .replace(/<a\b[^>]*\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (_, href: string, t: string) => `[${t.trim()}](${decode(href)})`)
      .replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/g, "**$2**")
      .replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/g, "*$2*")
      .replace(/<code\b[^>]*>([\s\S]*?)<\/code>/g, "`$1`")
      .replace(/<br\s*\/?>/g, "  \n")
      .replace(/<[^>]+>/g, "")
      .replace(/ +/g, " ")
      .trim();
  s = s.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/g, (_, t: string) => {
    const rows = [...t.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map((r) =>
      [...r[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => inline(c[1]).replace(/\|/g, "\\|")),
    );
    if (!rows.length) return "";
    const out = [rows[0], rows[0].map(() => "---"), ...rows.slice(1)].map((r) => `| ${r.join(" | ")} |`);
    return `\n\n${out.join("\n")}\n\n`;
  });
  s = s
    .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/g, (_, x: string) => `\n- ${inline(x)}`)
    .replace(/<\/?(ul|ol)\b[^>]*>/g, "\n\n")
    .replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g, (_, n: string, x: string) => `\n\n${"#".repeat(Math.min(6, Number(n) + shift))} ${inline(x)}\n\n`)
    .replace(/<p\b[^>]*class="[^"]*\bao-sub\b[^"]*"[^>]*>([\s\S]*?)<\/p>/g, (_, x: string) => `\n\n*${inline(x)}*\n\n`)
    .replace(/<p\b[^>]*>([\s\S]*?)<\/p>/g, (_, x: string) => `\n\n${inline(x)}\n\n`);
  s = inline(s.replace(/\n/g, "\u0000")).replace(/\u0000/g, "\n");
  return decode(
    s
      .split("\n")
      .map((l) => l.trim())
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim(),
  );
}

/** The privacy policy and imprint, converted from the server-rendered /privacy page */
function privacyMd(renderedHtml: string): string {
  const articles = [...renderedHtml.matchAll(/<article\b[^>]*\bpv-doc\b[^>]*>([\s\S]*?)<\/article>/g)].map((m) =>
    // the "legal" eyebrow is decoration
    htmlToMarkdown(m[1].replace(/<p\b[^>]*\bpv-eyebrow\b[^>]*>[\s\S]*?<\/p>/g, ""), 1),
  );
  if (articles.length < 2) throw new Error(`textmode: expected the privacy policy and the imprint in the /privacy HTML, found ${articles.length} article(s)`);
  return `
On the human page these are two Notepad windows (\`Privacy Policy.txt\` and \`Imprint.txt\`). This text is converted from that page's HTML at build time, so the two always match. Short version for agents: no cookies, no tracking, no ads, and reading this file stored nothing about you.

${articles.join("\n\n---\n\n")}
`;
}

// ── Discovery files ─────────────────────────────────────────────────────────

function llmsTxt(): string {
  const home = ROUTE_META["/"];
  return `# ${PERSON.name}

> ${home.description}

This is the personal website of ${PERSON.name} (${PERSON.title}). For humans it is a synthwave scene and a retro Windows-style desktop called MateffyOS; for agents every page has a Markdown twin with the same content: append \`.md\` to the page URL (the home page is ${abs("/index.md")}). The HTML pages also link their twin with \`<link rel="alternate" type="text/markdown">\`.

## Pages

${TEXT_PAGES.map((p) => `- [${p.label}](${abs(p.md)}): ${ROUTE_META[p.route].description}`).join("\n")}

## Elsewhere

- [Mátéffy Software Research](${LINKS.research}): the research lab; publications and open-source packages
- [GitHub (personal)](${LINKS.github}): open-source projects since 2016
- [GitHub (research)](${LINKS.githubOrg}): packages published by Mátéffy Software Research
- [immocore](${LINKS.immocore}): where ${PERSON.givenName} is CTO & founding engineer

## Optional

- [Every page in one file](${abs("/llms-full.txt")}): all Markdown twins concatenated
- [humans.txt](${abs("/humans.txt")}): who built this
- [Security contact](${abs("/.well-known/security.txt")}): RFC 9116
`;
}

function humansTxt(deps: Record<string, string>, builtOn: string): string {
  const v = (name: string) => (deps[name] ? ` ${deps[name].replace(/^[\^~]/, "")}` : "");
  return `/* TEAM */
  Everything (code, design, sysadmin of MateffyOS): ${PERSON.name}
  Role: ${PERSON.tagline}
  Contact: ${LINKS.email}
  GitHub: @capevace (personal), @mateffy (research)
  Twitter: @capevace
  From: ${PERSON.places[0]}, ${PERSON.basedIn}

  Desktop assistant: Clippo
  Role: answers questions, means well
  Location: bottom right corner, uninvited

/* THANKS */
  Everyone who ever filed an issue on one of the open-source projects.
  The 1990s, for the user interface.
  The 1980s, for the colour palette.

/* SITE */
  Last update: ${builtOn}
  Language: English
  Doctype: HTML5
  Standards: HTML5, CSS3, WebGL2, WebAssembly, Markdown (for the robots)
  Components: React${v("react")}, Vite${v("vite")}, TypeScript${v("typescript")}, Tailwind CSS${v("tailwindcss")}, Framer Motion${v("framer-motion")}, wouter${v("wouter")}
  Fonts: JetBrains Mono, Press Start 2P, Instrument Serif, Mrs Saint Delafield, Lazer84 (all self-hosted)
  Hosting: GitHub Pages, behind Cloudflare
  Text mode: ${SITE_URL}/llms.txt
`;
}

/**
 * robots.txt: everyone, AI agents included, may read everything. Content
 * Signals (contentsignals.org) say so explicitly for search and for AI answers
 * (ai-input); ai-train is left unstated (no preference expressed).
 */
function robotsTxt(): string {
  return `# robots.txt for ${host(SITE_URL)}
# Humans get a synthwave sunset. Robots get this file, and they are welcome:
# crawlers, search engines and AI agents may read everything here.
# Text-mode (Markdown) versions of every page are listed in ${SITE_URL}/llms.txt

User-agent: *
Content-Signal: search=yes, ai-input=yes
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;
}

/** RFC 9116. Expires one year after the build (the RFC recommends under a year). */
function securityTxt(now: Date): string {
  const expires = new Date(now);
  expires.setUTCFullYear(expires.getUTCFullYear() + 1);
  expires.setUTCHours(0, 0, 0, 0);
  return `# Found a security problem on ${host(SITE_URL)}?
# Please write to me before telling the world. Thank you!
Contact: mailto:${LINKS.email}
Expires: ${expires.toISOString().replace(/\.000Z$/, "Z")}
Preferred-Languages: en, de
Canonical: ${SITE_URL}/.well-known/security.txt
`;
}

// ── Entry point ─────────────────────────────────────────────────────────────

export type TextModeInput = {
  /** Server-rendered app HTML per route (only /privacy is needed) */
  rendered: Record<string, string>;
  /** package.json dependencies, for humans.txt */
  deps?: Record<string, string>;
  now?: Date;
};

/** All text-mode files: path in dist/ → contents */
export function buildTextMode({ rendered, deps = {}, now = new Date() }: TextModeInput): Record<string, string> {
  const builtOn = now.toISOString().slice(0, 10);
  const titles: Record<string, string> = {
    "/": `${PERSON.name}: ${PERSON.title}`,
    "/about": `About ${PERSON.name}`,
    "/projects": "Projects",
    "/research": "Research",
    "/contact": "Contact",
    "/privacy": "Privacy policy and imprint",
  };
  const privacyHtml = rendered["/privacy"];
  if (!privacyHtml) throw new Error("textmode: the rendered /privacy HTML is required");
  const bodies: Record<string, string> = {
    "/": homeMd(),
    "/about": aboutMd(),
    "/projects": projectsMd(),
    "/research": researchMd(),
    "/contact": contactMd(),
    "/privacy": privacyMd(privacyHtml),
  };
  const files: Record<string, string> = {};
  for (const page of TEXT_PAGES) files[page.md.slice(1)] = frame(page, titles[page.route], bodies[page.route], builtOn);
  // llmstxt.org: a URL without a file name gets index.html.md appended
  files["index.html.md"] = files["index.md"];
  files["llms.txt"] = llmsTxt();
  files["llms-full.txt"] =
    `# ${PERSON.name} · mateffy.me, every page in text mode\n\n> All Markdown twins of ${host(SITE_URL)} in one file, generated ${builtOn}. Index: ${abs("/llms.txt")}\n\n` +
    TEXT_PAGES.map((p) => `<!-- ${abs(p.md)} -->\n\n${files[p.md.slice(1)]}`).join("\n\n");
  files["humans.txt"] = humansTxt(deps, builtOn);
  files["robots.txt"] = robotsTxt();
  files[".well-known/security.txt"] = securityTxt(now);
  return files;
}
