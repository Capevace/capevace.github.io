// Facts for the /about page variants. Everything here is sourced: the old CV
// (personal-website/cv.jsx), the thesis repo, the project data and the site
// itself. Variants may rephrase and arrange these, but must not invent new
// facts (no made-up quotes, hobbies, numbers or employers).
import { useEffect } from "react";
import { projectsData } from "../../data/projects";
import type { Project } from "../projects/shared";
import { languagesOf, yearOf } from "../projects/shared";

export const PERSON = {
  name: "Lukas Mateffy",
  /** Hungarian spelling of the surname, as used by the research lab */
  nameAccented: "Lukas Mátéffy",
  givenName: "Lukas",
  familyName: "Mateffy",
  /** Subtitle under the site logo */
  title: "Software Researcher",
  /** Tagline from the old CV */
  tagline: "Software Researcher / Engineer / Architect",
  basedIn: "Germany",
  /** Places from the CV, in order */
  places: ["Lübeck", "Lüneburg"],
  bio: [
    "I'm a software researcher from Germany with over 15 years of development experience. I'm CTO and founding engineer at immocore GmbH, where we build software for commercial real estate.",
    "Under Mátéffy Software Research I publish open-source packages and tools for AI agents.",
    "I started tinkering with computers around 2012, and simply never stopped. I started out building websites and mobile apps and have since built countless open-source libraries, SaaS apps and plenty of other experiments.",
  ],
  portrait: {
    /** Transparent cut-out, holding a laptop, 760×953 */
    full: "/about/portrait.webp",
    /** Head and shoulders crop, transparent, 420×440 */
    head: "/about/portrait-head.webp",
    /** realistic passport-style photo for the Passport page (AI, from the System Properties portrait) */
    passport: "/about/passport-photo.webp",
    /** Pixel-art head crop (AI-generated from the photo), 420×420 */
    pixelHead: "/about/ai/pixel-head.webp",
    /** AI-generated scenes (Gemini image editing; only the face is kept), 720×964 */
    styles: [
      // Almost-seamless composites that are subtly off (deadpan)
      { id: "missioncontrol", label: "mission-control.jpg", src: "/about/ai/off-missioncontrol.webp", file: "apollo_scan_017.webp", alt: "Lukas in a hoodie and headphones giving a thumbs up in a 1969 mission control room", caption: "Houston, I have force-pushed to main." },
      { id: "river", label: "nature.bmp", src: "/about/ai/off-river.webp", file: "remote_work.webp", alt: "Lukas working at an office desk placed in the middle of a forest river", caption: "I have good connection in nature." },
      { id: "cow", label: "dogs.gif", src: "/about/ai/off-cow.webp", file: "IMG_1879.webp", alt: "Lukas in a camel coat walking a cow on a leash down a busy shopping street while looking at his phone", caption: "I'm more of a dog person." },
      { id: "studio90s", label: "cyberduck.bmp", src: "/about/ai/off-studio90s.webp", file: "family_portrait_1996.webp", alt: "Lukas in a 90s photo studio with a laser background, posing next to a giant rubber duck on its own chair", caption: "Me and my favourite FTP client." },
      { id: "flamingos", label: "flamingos.png", src: "/about/ai/off-flamingos.webp", file: "IMG_5520.webp", alt: "Lukas in a pink shirt reading a book in a leather armchair standing in a lagoon full of flamingos", caption: "I dress for the job I'd rather have." },
      { id: "llama", label: "llama.jpg", src: "/about/ai/off-llama.webp", file: "IMG_3104.webp", alt: "Lukas in sunglasses driving a car with a llama wearing a seatbelt in the passenger seat", caption: "I prefer to drive my ollama locally." },
    ] as { id: string; label: string; src: string; file: string; alt: string; caption?: string; pixelated?: boolean }[],
  },
};

export const LINKS = {
  email: "hello@mateffy.me",
  github: "https://github.com/capevace",
  githubOrg: "https://github.com/mateffy",
  twitter: "https://twitter.com/capevace",
  research: "https://mateffy.org",
  immocore: "https://immocore.com",
};

export type LifeEvent = {
  /** Start year (and end year if it's a span) */
  from: number;
  to?: number | "now";
  kind: "work" | "education" | "research" | "freelance" | "milestone";
  title: string;
  org?: string;
  place?: string;
  url?: string;
  /** One or two sentences, from the CV / repos */
  text: string;
  /** Concrete things from that period, with links where they exist */
  highlights?: { label: string; url?: string }[];
};

/** Life timeline, oldest first. Sourced from the CV and the repos. */
export const TIMELINE: LifeEvent[] = [
  {
    from: 2009,
    to: 2017,
    kind: "education",
    title: "Abitur",
    org: "Gymnasium Johanneum zu Lübeck",
    place: "Lübeck",
    text: "School in Lübeck, finished with the Abitur in 2017. Built a Laravel inventory app for the school's AV technicians.",
    highlights: [{ label: "Technik-Inventar", url: "https://github.com/Capevace/Technik-Inventar" }],
  },
  {
    from: 2012,
    to: "now",
    kind: "freelance",
    title: "Software Engineer & Web Developer",
    org: "Tinkering & Open Source",
    text: "Started tinkering with computers around 2012: websites and mobile apps at first, lots of WordPress, and open source alongside.",
    highlights: [
      { label: "WordPress License Server", url: "https://github.com/Capevace/wpls" },
      { label: "WordPress plugin updater", url: "https://github.com/Capevace/wordpress-plugin-updater" },
      { label: "15+ WordPress websites" },
    ],
  },
  {
    from: 2019,
    to: 2025,
    kind: "education",
    title: "B.Sc. Business Information Systems",
    org: "Leuphana University Lüneburg",
    place: "Lüneburg",
    text: "Bachelor's degree at Leuphana. Projects included a semi-autonomous UR5e robot arm that opens beer, and the thesis on Data Wizard.",
    highlights: [
      { label: "beer-robot (UR5e)", url: "https://github.com/Capevace/beer-robot" },
      { label: "Data Wizard", url: "https://data-wizard.ai" },
    ],
  },
  {
    from: 2022,
    to: "now",
    kind: "work",
    title: "CTO & Founding Engineer",
    org: "immocore GmbH",
    url: "https://immocore.com",
    text: "Leading technology at a real estate tech company: software architecture, development and the product's technical direction.",
  },
  {
    from: 2023,
    to: 2025,
    kind: "milestone",
    title: "Thesis: Data Wizard",
    org: "Leuphana University Lüneburg",
    text: "Submitted 13.03.2025: “Data Wizard: An Embeddable and Reusable Approach for Structured Data Extraction Using Large Language Models”.",
    highlights: [
      { label: "Thesis + source", url: "https://github.com/Capevace/bachelor-thesis-submission" },
      { label: "data-wizard.ai", url: "https://data-wizard.ai" },
    ],
  },
  {
    from: 2024,
    to: "now",
    kind: "research",
    title: "Mátéffy Software Research",
    url: "https://mateffy.org",
    text: "Publishing open-source packages and tools for AI agents, such as Laravel Introspect, Laraperf, Gesetz, Struktur and Dialekt.",
    highlights: [
      { label: "mateffy.org", url: "https://mateffy.org" },
      { label: "github.com/mateffy", url: "https://github.com/mateffy" },
    ],
  },
];

/** Technologies, from the CV skills and what the projects are written in */
export const STACK = {
  daily: ["PHP", "Laravel", "TypeScript", "React", "Livewire"],
  also: ["JavaScript", "Rust", "Python", "Swift", "WordPress"],
  /** work that isn't in the projects list (client WordPress sites, 2012–2018) */
  extraUsage: { WordPress: 15 } as Record<string, number>,
};

/**
 * Recurring themes, each backed by real projects (no invented hobbies).
 * Useful for "interests" / "side quests" sections.
 */
export const THEMES: { theme: string; projects: string[] }[] = [
  { theme: "Tools for AI coding agents", projects: ["Laravel Introspect", "Laraperf", "Gesetz", "research.actor", "Laravel Codebase MCP"] },
  { theme: "Structured data extraction with LLMs", projects: ["Struktur", "Data-Wizard.ai", "LLMagic", "Thesis: Data Wizard"] },
  { theme: "Laravel packages", projects: ["Laravel Job Progress", "Optiwire", "Cabinet for Laravel", "Tailpipe", "laravel-gpt"] },
  { theme: "Laravel in Rust & WebAssembly", projects: ["Laravel Tenants", "laravel-rust-wasm", "Rustwire"] },
  { theme: "Home automation & hardware", projects: ["halbert", "homebridge-http-tv", "433MHz", "rgb-led-driver", "GPIO Bridge Server"] },
  { theme: "Robots and games", projects: ["beer-robot", "chrome-dino-machine-learning", "shithead", "CrusaderAI"] },
  { theme: "Music & ukulele", projects: ["Listmate", "my-ukulele-tabs", "ukulele-chords", "serato-now-playing", "mixer"] },
  { theme: "macOS & iOS apps", projects: ["BetterPiP", "Alpaca", "EmergencyFuel"] },
];

/** Numbers computed from the real project data */
export function useAboutStats() {
  const all = projectsData.filter((p) => p.date && p.date !== "now" && p.description);
  const stars = all.reduce((s, p) => s + (p.stars ?? 0), 0);
  const firstYear = Math.min(...all.map(yearOf));
  const langs = new Set(all.flatMap(languagesOf));
  const mostStarred = [...all].sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0)).slice(0, 5);
  return {
    projects: all.length,
    stars,
    firstProjectYear: firstYear,
    codingSince: 2012,
    languages: [...langs],
    mostStarred,
    latest: [...all].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
  };
}

export const findProject = (name: string): Project | undefined => projectsData.find((p) => p.name === name);

/**
 * Lighten the site header (logo subtitle + nav) while a variant with a dark
 * background is shown. Sets html[data-header="dark"]; see assets/style.css.
 */
export function useDarkHeader(on: boolean) {
  useEffect(() => {
    if (!on) return;
    document.documentElement.dataset.header = "dark";
    return () => {
      delete document.documentElement.dataset.header;
    };
  }, [on]);
}
