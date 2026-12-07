// What Clippo can see: shared data helpers and a snapshot of what's on
// screen right now (route + open windows, focused one first), read from the
// desktop's DOM on demand (never in render, never at idle).
import { useAboutStats } from "../about/aboutData";
import { projectsData } from "../../data/projects";
import { PUBLICATIONS } from "../research/researchData";
import type { Project } from "../projects/shared";
import type { PageId } from "../os/wm";

export const ASSISTANT_NAME = "Clippo";

export const PROJECTS = projectsData.filter((p) => p.name && p.date);
export const stats = () => useAboutStats(); // plain computation despite the name


export const PAGE_INFO: Record<PageId, { label: string; path: string; about: string }> = {
  about: {
    label: "About",
    path: "/about",
    about: "the About page: About Me.txt, a portrait, System Properties, history.log (his life timeline), Side Quests (recurring project themes) and a New Message window",
  },
  projects: {
    label: "Projects",
    path: "/projects",
    about: "the Projects page: windows for the featured projects and the All Projects explorer with every project",
  },
  research: {
    label: "Research",
    path: "/research",
    about: "the Research page: everything published on mateffy.org (Library, Reader, the thesis as a printout, and a Lab Notebook about Mátéffy Software Research)",
  },
  contact: {
    label: "Contact",
    path: "/contact",
    about: "the Contact page: a mail client, an Address Book, a business card with vCard, and a Dial-Up Networking gag",
  },
  privacy: {
    label: "Privacy",
    path: "/privacy",
    about: "the privacy policy: no cookies, anonymous visitor statistics with PostHog, hosting on GitHub Pages behind Cloudflare",
  },
};

// ── page snapshot ───────────────────────────────────────────────────────────

export interface WinSnap {
  id: string;
  title: string;
  text: string;
  active: boolean;
}

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

/** Open (not minimized) windows of the shown page, focused first, then by z-order */
export function readWindows(route: PageId | null): WinSnap[] {
  if (!route || typeof document === "undefined") return [];
  const layer = document.querySelector(`.os-page[data-page="${route}"]:not([data-staged])`);
  if (!layer) return [];
  const wins = [...layer.querySelectorAll<HTMLElement>("[data-win]:not([data-min])")];
  return wins
    .map((el) => {
      const title = squash(el.querySelector(".os-titlebar-text")?.textContent ?? "");
      const raw = squash(el.innerText || el.textContent || "");
      return {
        id: el.dataset.win!,
        title,
        text: raw.startsWith(title) ? raw.slice(title.length).trim() : raw,
        active: el.classList.contains("os-active"),
        z: Number(el.style.zIndex) || 0,
      };
    })
    .sort((a, b) => Number(b.active) - Number(a.active) || b.z - a.z)
    .map(({ z: _z, ...w }) => w);
}

// ── what is the visitor looking at? ─────────────────────────────────────────

export type Subject = { kind: "project"; p: Project } | { kind: "pub"; slug: string; name: string };

const PROJECT_NAMES = [...PROJECTS].filter((p) => p.name.length >= 4).sort((a, b) => b.name.length - a.name.length);
const pubName = (short: string) => short.replace(/\s*\(.*\)$/, "");

/** A project or publication mentioned in a window's title or opening text */
export function subjectOf(w: WinSnap): Subject | null {
  const hay = `${w.title} ${w.text.slice(0, 220)}`.toLowerCase();
  for (const a of PUBLICATIONS) if (hay.includes(a.title.toLowerCase()) || w.title.includes(pubName(a.short))) return { kind: "pub", slug: a.slug, name: pubName(a.short) };
  for (const p of PROJECT_NAMES) if (w.title.toLowerCase() === p.name.toLowerCase()) return { kind: "project", p };
  return null;
}

/** One window, cheaply (textContent: no layout), for the focus hook */
export function windowSnap(id: string): WinSnap | null {
  const el = document.querySelector<HTMLElement>(`.os-page:not([data-staged]) [data-win="${CSS.escape(id)}"]:not([data-min])`);
  if (!el) return null;
  const title = squash(el.querySelector(".os-titlebar-text")?.textContent ?? "");
  const body = squash((el.textContent ?? "").slice(0, 2000));
  return { id, title, text: body.startsWith(title) ? body.slice(title.length).trim() : body, active: true };
}
