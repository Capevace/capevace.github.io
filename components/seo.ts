// Per-route metadata: <title>, description, canonical URL, Open Graph and
// Twitter cards, plus Person structured data. Used by prerender.js (static
// HTML for crawlers and link previews) and by App (document.title and the
// description while navigating client-side). Facts match the site content.
import { projectsData } from "../data/projects";

export const SITE_URL = "https://mateffy.me";

const projectCount = projectsData.filter((p) => p.date && p.date !== "now" && p.description).length;
const featured = projectsData
  .filter((p) => p.featured)
  .sort((a, b) => a.featured! - b.featured!)
  .map((p) => p.name);

export type RouteMeta = {
  path: string;
  title: string;
  description: string;
  /** 1200×630 preview image in public/og/ */
  image: string;
  imageAlt: string;
  type?: "website" | "profile";
};

export const ROUTE_META: Record<string, RouteMeta> = {
  "/": {
    path: "/",
    title: "Lukas Mateffy · Software Researcher",
    description:
      "Lukas Mateffy is a software researcher from Germany: CTO & founding engineer at immocore and author of open-source packages and tools for AI agents.",
    image: "/og/home.jpg",
    imageAlt: "MateffyOS desktop with a System Properties window: a pixel-art portrait of Lukas on a little monitor, registered to Lukas Mateffy, CTO at immocore",
    type: "profile",
  },
  "/about": {
    path: "/about",
    title: "About Lukas Mateffy · MateffyOS",
    description:
      "Who Lukas Mateffy is: from school in Lübeck and a B.Sc. at Leuphana in Lüneburg to CTO at immocore and Mátéffy Software Research, told as a retro desktop.",
    image: "/og/about.jpg",
    imageAlt: "MateffyOS desktop with a System Properties window: a pixel-art portrait of Lukas on a little monitor, registered to Lukas Mateffy, CTO at immocore",
    type: "profile",
  },
  "/projects": {
    path: "/projects",
    title: "Projects · Lukas Mateffy",
    description: `${projectCount} open-source projects since 2016, including ${featured.slice(0, 5).join(", ")}: libraries, tools and experiments for Laravel, TypeScript, Rust and AI coding agents.`,
    image: "/og/projects.jpg",
    imageAlt: "MateffyOS desktop with the All Projects explorer listing 74 projects by name, date, type and language",
  },
  "/research": {
    path: "/research",
    title: "Research · Lukas Mateffy",
    description:
      "Articles, project write-ups and a thesis from Mátéffy Software Research, 2021–2026: AI coding agents, agent coordination, LLM-based data extraction (Data Wizard, Struktur) and Laravel tooling.",
    image: "/og/research.jpg",
    imageAlt: "MateffyOS desktop with a print preview of the Data Wizard bachelor's thesis on green-bar printer paper",
  },
  "/privacy": {
    path: "/privacy",
    title: "Privacy · Lukas Mateffy",
    description:
      "Privacy policy and imprint of mateffy.me: no cookies, no tracking, anonymous visitor statistics with PostHog (EU), hosting on GitHub Pages behind Cloudflare.",
    image: "/og/home.jpg",
    imageAlt: "MateffyOS desktop",
  },
  "/contact": {
    path: "/contact",
    title: "Contact · Lukas Mateffy",
    description:
      "Get in touch with Lukas Mateffy: write to hello@mateffy.me, find him on GitHub (capevace, mateffy) and Twitter, or save his vCard.",
    image: "/og/contact.jpg",
    imageAlt: "MateffyOS desktop with a synthwave business card for Lukas Mateffy in a vCard window",
  },
};

export const metaFor = (path: string): RouteMeta => ROUTE_META[path.replace(/\/+$/, "") || "/"] ?? ROUTE_META["/"];

/** The page's Markdown twin ("text mode" for agents, built by components/textmode.ts) */
export const markdownPath = (path: string) => {
  const p = metaFor(path).path;
  return p === "/" ? "/index.md" : `${p}.md`;
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const PERSON_LD = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Lukas Mateffy",
  alternateName: "Lukas Mátéffy",
  url: SITE_URL,
  image: `${SITE_URL}/about/portrait-head.webp`,
  jobTitle: "CTO & Founding Engineer",
  worksFor: { "@type": "Organization", name: "immocore GmbH", url: "https://immocore.com" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Leuphana University Lüneburg" },
  email: "mailto:hello@mateffy.me",
  sameAs: ["https://github.com/capevace", "https://github.com/mateffy", "https://twitter.com/capevace", "https://mateffy.org"],
  knowsAbout: ["Laravel", "PHP", "TypeScript", "AI coding agents", "Structured data extraction"],
};

/** <head> tags for a route (everything except <title>) */
export function headTags(path: string): string {
  const m = metaFor(path);
  const url = SITE_URL + (m.path === "/" ? "/" : m.path);
  const image = SITE_URL + m.image;
  const tags = [
    `<meta name="description" content="${esc(m.description)}" />`,
    `<meta name="author" content="Lukas Mateffy" />`,
    `<link rel="canonical" href="${url}" />`,
    `<link rel="alternate" type="text/markdown" href="${markdownPath(m.path)}" title="${esc(m.title)} (Markdown)" />`,
    `<link rel="author" type="text/plain" href="/humans.txt" />`,
    `<meta property="og:site_name" content="Lukas Mateffy" />`,
    `<meta property="og:type" content="${m.type ?? "website"}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(m.imageAlt)}" />`,
    `<meta property="og:locale" content="en_US" />`,
    ...(m.type === "profile"
      ? [`<meta property="profile:first_name" content="Lukas" />`, `<meta property="profile:last_name" content="Mateffy" />`]
      : []),
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:site" content="@capevace" />`,
    `<meta name="twitter:creator" content="@capevace" />`,
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.description)}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    `<meta name="twitter:image:alt" content="${esc(m.imageAlt)}" />`,
  ];
  if (m.path === "/" || m.path === "/about") {
    tags.push(`<script type="application/ld+json">${JSON.stringify(PERSON_LD).replace(/</g, "\\u003c")}</script>`);
  }
  return tags.join("\n        ");
}
