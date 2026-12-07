// MateffyOS /about: the window set for the shared desktop (components/os).
// The windows tell the story: About Me.txt (who), portrait.webp (what he
// looks like), System Properties (what he runs: roles, stack, real stats),
// Setup Log (where he comes from), Side Quests (what he tinkers with) and a
// mail window (how to reach him). The taskbar groups them by topic, with
// upward menus that jump straight to a tab, a log entry or a theme.
// Static by design: no idle animation.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { LINKS, PERSON, STACK, THEMES, TIMELINE, type LifeEvent, findProject, useAboutStats } from "./aboutData";
import { projectsData } from "../../data/projects";
import { copyText, languagesOf, linksOf, techOf, yearOf } from "../projects/shared";
import { Pix, type IconName } from "../os/pix";
import { OSWindow } from "../os/Window";
import { useMgr, useWM, useWindowMessages, type Manager, type MenuEntry, type PageDef, type WinMeta } from "../os/wm";
import "./about-os.css";

// ── Facts derived from the data ─────────────────────────────────────────────

const NOW_YEAR = new Date().getFullYear();
const ALL_PROJECTS = projectsData.filter((p) => p.date && p.date !== "now" && p.description);

const KIND: Record<LifeEvent["kind"], { label: string; color: string; icon: IconName }> = {
  education: { label: "Education", color: "#4ee8f5", icon: "library" },
  freelance: { label: "Tinkering", color: "#ffd36e", icon: "tool" },
  work: { label: "Work", color: "#f0486c", icon: "building" },
  milestone: { label: "Milestone", color: "#ff7ae0", icon: "sun" },
  research: { label: "Research", color: "#9d4edd", icon: "research" },
};

/** Short labels for the Gantt rows (falls back to the title) */
const SHORT: Record<string, string> = {
  Abitur: "School, Lübeck",
  "Software Engineer & Web Developer": "Tinkering",
  "B.Sc. Business Information Systems": "B.Sc., Leuphana",
  "CTO & Founding Engineer": "immocore",
  "Thesis: Data Wizard": "Thesis",
  "Mátéffy Software Research": "Mateffy Research",
};

const endOf = (e: LifeEvent) => (e.to === "now" ? NOW_YEAR : (e.to ?? e.from));
const spanOf = (e: LifeEvent) => (e.to === "now" ? `${e.from} – now` : e.to ? `${e.from} – ${e.to}` : `${e.from}`);

/** How many projects mention a stack item in their technology or language */
const usageOf = (item: string) => {
  const name = item.replace(/\s*\(.*\)$/, "").toLowerCase();
  const listed = ALL_PROJECTS.filter(
    (p) => techOf(p).some((t) => t.toLowerCase() === name) || languagesOf(p).some((l) => l.toLowerCase() === name),
  ).length;
  const extra = Object.entries(STACK.extraUsage).find(([k]) => k.toLowerCase() === name)?.[1] ?? 0;
  return listed + extra;
};

// ── Windows ─────────────────────────────────────────────────────────────────

type WinId = "readme" | "portrait" | "system" | "history" | "quests" | "mail";

const WINDOWS: (WinMeta & { id: WinId })[] = [
  { id: "readme", title: "About Me.txt - Notepad", short: "About Me.txt", icon: "doc", group: "me" },
  { id: "portrait", title: "portrait.webp - Image Viewer", short: "portrait.webp", icon: "image", group: "me" },
  { id: "system", title: "System Properties", short: "System Properties", icon: "computer", group: "me" },
  { id: "history", title: "Setup Log - lukas.log", short: "lukas.log", icon: "hourglass", group: "log" },
  { id: "quests", title: "C:\\Lukas\\Side Quests", short: "Side Quests", icon: "folderOpen", group: "quests" },
  { id: "mail", title: "New Message", short: "New Message", icon: "mail", group: "contact" },
];

/**
 * Window chrome + the about windows' extras (decorative menu bar, status bar).
 * The outer slot is the grid cell; it keeps the window's place while the
 * window is minimized.
 */
const Win: React.FC<{
  id: WinId;
  bodyClassName?: string;
  status?: React.ReactNode;
  menu?: string[];
  children: React.ReactNode;
}> = ({ id, bodyClassName = "", status, menu, children }) => (
  <div className={`ao-slot ao-win-${id}`}>
    <OSWindow id={id} className={`ao-win ao-win-${id}`}>
      {menu && (
        <div className="ao-menubar" aria-hidden="true">
          {menu.map((m) => (
            <span key={m}>
              <u>{m[0]}</u>
              {m.slice(1)}
            </span>
          ))}
        </div>
      )}
      <div className={`flex-1 min-h-0 ${bodyClassName}`}>{children}</div>
      {status && <div className="mt-[2px] flex gap-[2px] text-[11px] text-[#3d2c55]">{status}</div>}
    </OSWindow>
  </div>
);

const Field: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = "", children }) => (
  <span className={`os-field-thin px-2 py-[3px] truncate ${className}`}>{children}</span>
);

const Ext: React.FC<{ href: string; className?: string; children: React.ReactNode }> = ({ href, className = "", children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
    {children}
  </a>
);

const Rule: React.FC<{ n: number }> = ({ n }) => (
  <span aria-hidden="true" className="ao-rule">
    {"=".repeat(n)}
  </span>
);

// ── 1. About Me.txt ─────────────────────────────────────────────────────────

const Readme: React.FC<{ projects: number; since: number; onOpen: (id: WinId) => void; onProjects: () => void }> = ({
  projects,
  since,
  onOpen,
  onProjects,
}) => {
  const school = TIMELINE.find((e) => e.kind === "education" && e.place === "Lübeck");
  const uni = TIMELINE.find((e) => e.kind === "education" && e.place === "Lüneburg");
  const words = useMemo(() => PERSON.bio.join(" ").split(/\s+/).length, []);
  return (
    <Win
      id="readme"
      menu={["File", "Edit", "Format", "View", "Help"]}
      bodyClassName="p-[2px]"
      status={
        <>
          <Field className="flex-1">Ln 1, Col 1</Field>
          <Field>{words} words in the bio</Field>
          <Field className="hidden sm:block">UTF-8</Field>
        </>
      }
    >
      <div className="os-sunken os-white ao-notepad h-full">
        <p className="ao-hello">
          Hi, I'm <strong>{PERSON.name}</strong>.
        </p>
        <p className="ao-sub">
          {PERSON.title} <span aria-hidden="true">·</span> {PERSON.tagline}
        </p>

        <h3>
          Who I am
          <Rule n={8} />
        </h3>
        <p>
          I'm a software developer from {PERSON.basedIn}. I'm CTO and founding engineer at{" "}
          <Ext href={LINKS.immocore}>immocore GmbH</Ext>, where we build software for commercial real estate.
        </p>
        <p>
          Under <Ext href={LINKS.research}>Mátéffy Software Research</Ext> I publish open-source packages, mostly for
          Laravel and for AI coding agents.
        </p>
        <p>{PERSON.bio[2]}</p>

        <h3>
          Where I come from
          <Rule n={17} />
        </h3>
        <ul className="ao-route">
          <li>
            <span className="ao-route-place">{PERSON.places[0]}</span>
            <span>Abitur at the {school?.org}</span>
          </li>
          <li>
            <span className="ao-route-place">{PERSON.places[1]}</span>
            <span>{uni?.title} at Leuphana</span>
          </li>
          <li>
            <span className="ao-route-place">today</span>
            <span>CTO at immocore GmbH</span>
          </li>
          <li>
            <span className="ao-route-place" aria-hidden="true"></span>
            <span>Running Mátéffy Software Research</span>
          </li>
        </ul>

        <h3>
          What I do
          <Rule n={9} />
        </h3>
        <ul className="ao-bullets">
          <li>lead technology at immocore: architecture, development, technical direction</li>
          <li>publish Laravel packages and tools for AI coding agents</li>
          <li>
            build things: over {Math.floor(projects / 10) * 10} projects since {since}, all in{" "}
            <button type="button" className="ao-inline-link" onClick={onProjects}>
              My Projects
            </button>
          </li>
        </ul>
      </div>
    </Win>
  );
};

// ── 2. portrait.webp ────────────────────────────────────────────────────────

const Portrait: React.FC = () => {
  // AI-generated scenes of Lukas (see aboutData PERSON.portrait.styles)
  const styles = PERSON.portrait.styles;
  const [i, setI] = useState(0);
  const st = styles[i];
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const onTabKey = (e: React.KeyboardEvent, n: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (n + (e.key === "ArrowRight" ? 1 : styles.length - 1)) % styles.length;
    setI(next);
    tabRefs.current[next]?.focus();
  };
  return (
    <Win
      id="portrait"
      bodyClassName="flex flex-col px-[6px] pt-[8px] pb-[6px]"
      status={
        <>
          <Field className="flex-1">{st.file}</Field>
          <Field>
            {i + 1} / {styles.length}
          </Field>
        </>
      }
    >
      <div role="tablist" aria-label="Pictures" className="ao-tabs ao-tabs-wrap">
        {styles.map((x, n) => (
          <button
            key={x.id}
            ref={(el) => {
              tabRefs.current[n] = el;
            }}
            type="button"
            role="tab"
            id={`ao-ptab-${x.id}`}
            aria-selected={n === i}
            aria-controls="ao-ppanel"
            tabIndex={n === i ? 0 : -1}
            onClick={() => setI(n)}
            onKeyDown={(e) => onTabKey(e, n)}
            className="ao-tab"
          >
            {x.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="ao-ppanel" aria-labelledby={`ao-ptab-${st.id}`} className="ao-tabpanel flex-1 flex flex-col p-[6px]">
        {/* the picture always fills the frame (cropped, never letterboxed) */}
        <div className="os-sunken relative flex-1 aspect-[3/4] min-h-[320px] overflow-hidden bg-[#1e1433]">
          <img
            key={st.src}
            src={st.src}
            width={720}
            height={964}
            alt={st.alt}
            className="ao-portrait absolute inset-[2px] block h-[calc(100%-4px)] w-[calc(100%-4px)] object-cover object-[50%_30%]"
            draggable={false}
          />
        </div>
        {st.caption && (
          <p className="mt-[5px] px-2 py-[5px] text-center text-[12.5px] italic text-[#2b1a40] bg-[#fffdf4] os-sunken">
            “{st.caption}”
          </p>
        )}
      </div>
    </Win>
  );
};

// ── 3. System Properties ────────────────────────────────────────────────────

type Tab = "general" | "components" | "performance";
const TABS: { id: Tab; label: string }[] = [
  { id: "general", label: "General" },
  { id: "components", label: "Components" },
  { id: "performance", label: "Performance" },
];

const SystemProps: React.FC<{ stats: ReturnType<typeof useAboutStats>; onClose: () => void }> = ({ stats, onClose }) => {
  const [tab, setTab] = useState<Tab>("general");
  useWindowMessages("system", (m) => setTab((m as { tab: Tab }).tab));
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = (i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    setTab(TABS[n].id);
    tabRefs.current[n]?.focus();
  };

  const perYear = useMemo(() => {
    const m = new Map<number, number>();
    for (const p of ALL_PROJECTS) m.set(yearOf(p), (m.get(yearOf(p)) ?? 0) + 1);
    const years: [number, number][] = [];
    for (let y = stats.firstProjectYear; y <= Math.max(...m.keys()); y++) years.push([y, m.get(y) ?? 0]);
    return years;
  }, [stats.firstProjectYear]);
  const maxPerYear = Math.max(...perYear.map(([, n]) => n));
  // "Running since" is the year the system (Lukas) first booted
  const RUNNING_SINCE = 1999;
  const uptime = NOW_YEAR - RUNNING_SINCE;

  return (
    <Win id="system" bodyClassName="flex flex-col px-[6px] pt-[8px] pb-[6px]">
      <div role="tablist" aria-label="System Properties" className="ao-tabs">
        {TABS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`ao-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`ao-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            onKeyDown={(e) => onTabKey(e, i)}
            className="ao-tab"
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`ao-panel-${tab}`} aria-labelledby={`ao-tab-${tab}`} className="ao-tabpanel flex-1">
        {tab === "general" && (
          <div className="flex flex-col sm:flex-row gap-5 p-4 text-[12px] leading-[1.55]">
            <div className="flex sm:flex-col items-center gap-3 sm:w-[128px] flex-none">
              <div className="ao-monitor" aria-hidden="true">
                <div className="ao-monitor-screen">
                  <img src={PERSON.portrait.pixelHead} alt="" width={420} height={420} style={{ imageRendering: "pixelated" }} />
                </div>
                <div className="ao-monitor-stand" />
              </div>
              <div className="font-['Lazer84',sans-serif] text-[22px] leading-none tracking-wider text-[#2b1055]">
                Mateffy<span className="text-[#d4418e]">OS</span>
              </div>
            </div>
            <dl className="ao-dl flex-1 min-w-0">
              <dt>Registered to:</dt>
              <dd>
                <strong>{PERSON.name}</strong>
                <br />
                {PERSON.tagline}
              </dd>
              <dt>Location:</dt>
              <dd>
                {PERSON.basedIn}
              </dd>
              <dt>Currently running:</dt>
              <dd>
                CTO &amp; Founding Engineer, <Ext href={LINKS.immocore}>immocore GmbH</Ext>
                <br />
                <Ext href={LINKS.research}>Mátéffy Software Research</Ext>
              </dd>
              <dt>Running since:</dt>
              <dd>
                {RUNNING_SINCE} ({uptime} years uptime)
              </dd>
            </dl>
          </div>
        )}

        {tab === "components" && (
          <div className="p-3 text-[12px]">
            <p className="leading-[1.5]">Installed components. The number is how many listed projects use each one.</p>
            {(
              [
                ["Daily drivers", STACK.daily, true],
                ["Also installed", STACK.also, false],
              ] as const
            ).map(([label, items, daily]) => (
              <fieldset key={label} className="ao-group mt-3">
                <legend>{label}</legend>
                <ul className="os-sunken os-white p-[2px]">
                  {items.map((item) => {
                    const n = usageOf(item);
                    return (
                      <li key={item} className="ao-comp">
                        <span className={`ao-check ${daily ? "ao-check-on" : ""}`} aria-hidden="true" />
                        <span className="flex-1 truncate">{item}</span>
                        <span className="text-[#7d6b95] tabular-nums">{n ? `${n} project${n === 1 ? "" : "s"}` : "—"}</span>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            ))}
          </div>
        )}

        {tab === "performance" && (
          <div className="p-3 text-[12px] flex flex-col gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  ["Projects", stats.projects],
                  ["GitHub ★", stats.stars],
                  ["Languages", stats.languages.length],
                  ["First", stats.firstProjectYear],
                ] as const
              ).map(([k, v]) => (
                <fieldset key={k} className="ao-group">
                  <legend>{k}</legend>
                  <div className="ao-lcd">{v}</div>
                </fieldset>
              ))}
            </div>
            <fieldset className="ao-group">
              <legend>Projects per year</legend>
              <ol className="ao-histo" aria-label="Projects per year">
                {perYear.map(([y, n]) => (
                  <li key={y} title={`${y}: ${n}`}>
                    <span className="sr-only">
                      {y}: {n} projects
                    </span>
                    <span className="ao-histo-bar" aria-hidden="true">
                      {Array.from({ length: n ? Math.max(1, Math.round((n / maxPerYear) * 12)) : 0 }, (_, i) => (
                        <i key={i} />
                      ))}
                    </span>
                    <span className="ao-histo-y" aria-hidden="true">
                      {`'${String(y).slice(2)}`}
                    </span>
                  </li>
                ))}
              </ol>
            </fieldset>
            <fieldset className="ao-group">
              <legend>Most starred</legend>
              <ol className="os-sunken os-white p-[2px]">
                {stats.mostStarred.map((p, i) => {
                  const url = p.githubUrl ?? p.publicUrl;
                  return (
                    <li key={p.name} className="ao-comp">
                      <span className="w-5 text-[#7d6b95] tabular-nums">{i + 1}.</span>
                      <span className="flex-1 truncate">{url ? <Ext href={url}>{p.name}</Ext> : p.name}</span>
                      <span className="tabular-nums">★ {p.stars}</span>
                    </li>
                  );
                })}
              </ol>
            </fieldset>
          </div>
        )}
      </div>
      <div className="flex justify-end gap-[6px] pt-[8px]">
        <button type="button" className="os-btn min-w-[76px]" onClick={onClose}>
          OK
        </button>
        <button type="button" className="os-btn min-w-[76px]" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="os-btn min-w-[76px]" disabled>
          Apply
        </button>
      </div>
    </Win>
  );
};

// ── 4. Setup Log ────────────────────────────────────────────────────────────

const START = TIMELINE[0].from;

/** Entries pinned to the top of the log, in this order; the rest follow newest first */
const LOG_PINNED = ["CTO & Founding Engineer", "Mátéffy Software Research", "Thesis: Data Wizard"];

/** The timeline in log order, each entry with its chronological index (used for `data-entry` and the number) */
const LOG_ENTRIES = [
  ...LOG_PINNED.flatMap((title) => TIMELINE.flatMap((e, i) => (e.title === title ? [{ e, i }] : []))),
  ...TIMELINE.map((e, i) => ({ e, i }))
    .filter(({ e }) => !LOG_PINNED.includes(e.title))
    .reverse(),
];

const SetupLog: React.FC = () => {
  const years = NOW_YEAR - START + 1;
  // Entry picked from the taskbar's lukas.log menu
  const [hit, setHit] = useState<number | null>(null);
  useWindowMessages("history", (m) => setHit((m as { entry: number }).entry));
  const axis = Array.from({ length: years }, (_, i) => START + i);
  return (
    <Win
      id="history"
      bodyClassName="flex flex-col gap-[6px] p-[6px]"
      status={
        <>
          <Field className="flex-1">{TIMELINE.length} entries</Field>
          <Field>{START} → now</Field>
          <Field className="hidden sm:block">still running</Field>
        </>
      }
    >
      <div className="flex items-center gap-3 px-1 pt-1">
        <Pix name="hourglass" size={32} />
        <div className="min-w-0">
          <p className="font-bold text-[13px]">Installing {PERSON.name}…</p>
          <p className="text-[11px] text-[#5a4870]">
            Setup has been running since {START}. From {PERSON.places.join(" to ")}, and on from there.
          </p>
        </div>
      </div>

      {/* Gantt chart of the timeline (the log below has the same content as text) */}
      <figure className="os-sunken os-white p-[8px]">
        <div className="ao-gantt" style={{ "--years": years } as React.CSSProperties} aria-hidden="true">
          {TIMELINE.map((e) => (
            <React.Fragment key={e.title}>
              <span className="ao-gantt-label">{SHORT[e.title] ?? e.title}</span>
              <span className="ao-gantt-track">
                <span
                  className={`ao-gantt-bar ${e.to === "now" ? "ao-gantt-open" : ""}`}
                  style={
                    {
                      "--from": e.from - START,
                      "--len": endOf(e) - e.from + 1,
                      "--c": KIND[e.kind].color,
                    } as React.CSSProperties
                  }
                />
              </span>
            </React.Fragment>
          ))}
          <span />
          <span className="ao-gantt-axis">
            {axis.map((y) => (
              <span key={y}>
                {(y - START) % 4 === 0 || (y === NOW_YEAR && (y - START) % 4 > 1) ? `'${String(y).slice(2)}` : ""}
              </span>
            ))}
          </span>
        </div>
        <figcaption className="ao-legend">
          {(Object.keys(KIND) as LifeEvent["kind"][]).map((k) => (
            <span key={k}>
              <i style={{ background: KIND[k].color }} />
              {KIND[k].label}
            </span>
          ))}
        </figcaption>
      </figure>

      {/* The log itself */}
      <ol className="os-sunken os-white ao-log p-[2px]">
        {LOG_ENTRIES.map(({ e, i }) => (
          <li key={e.title} className="ao-log-entry" data-entry={i} data-hit={hit === i || undefined}>
            <div className="ao-log-head">
              <Pix name={KIND[e.kind].icon} size={16} />
              <span className="ao-log-years">{spanOf(e)}</span>
              <span className="ao-kind" style={{ "--c": KIND[e.kind].color } as React.CSSProperties}>
                {KIND[e.kind].label}
              </span>
              <span className="ml-auto text-[10px] text-[#8d7ca3] hidden sm:inline" aria-hidden="true">
                #{String(i + 1).padStart(3, "0")}
              </span>
            </div>
            <h3 className="ao-log-title">{e.url ? <Ext href={e.url}>{e.title}</Ext> : e.title}</h3>
            {(e.org || e.place) && (
              <p className="ao-log-org">
                {e.org}
                {e.org && e.place && " · "}
                {e.place}
              </p>
            )}
            <p className="ao-log-text">{e.text}</p>
            {e.highlights && (
              <ul className="flex flex-wrap gap-[6px] mt-2" aria-label="Highlights">
                {e.highlights.map((h) => (
                  <li key={h.label}>
                    {h.url ? (
                      <Ext href={h.url} className="os-btn ao-chip">
                        <Pix name={h.url.includes("github.com") ? "terminal" : "globe"} size={16} />
                        {h.label}
                      </Ext>
                    ) : (
                      <span className="ao-chip ao-chip-plain">{h.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </Win>
  );
};

// ── 5. Side Quests ──────────────────────────────────────────────────────────

const SideQuests: React.FC = () => {
  const [sel, setSel] = useState(0);
  useWindowMessages("quests", (m) => setSel((m as { theme: number }).theme));
  const theme = THEMES[sel];
  const files = theme.projects.map((name) => ({ name, p: findProject(name) }));
  return (
    <Win
      id="quests"
      bodyClassName="flex flex-col"
      status={
        <>
          <Field className="w-[110px] flex-none">{files.length} object(s)</Field>
          <Field className="flex-1">{THEMES.length} folders</Field>
        </>
      }
    >
      <div className="flex items-center gap-2 px-[6px] py-[6px] border-b border-[#9583ad] shadow-[0_1px_0_#fffaff]">
        <span className="text-[12px] text-[#5a4870] hidden sm:inline">Address</span>
        <div className="os-input flex items-center gap-2 flex-1 min-w-0 px-2">
          <Pix name="folderOpen" size={16} />
          <span className="truncate text-[12px]">C:\Lukas\Side Quests\{theme.theme}</span>
        </div>
      </div>
      <div className="flex flex-col md:flex-row gap-[6px] p-[6px] min-h-0">
        <ul className="os-sunken os-white ao-folders p-[4px] md:w-[44%] flex-none" aria-label="Themes">
          {THEMES.map((t, i) => (
            <li key={t.theme}>
              <button type="button" className="ao-folder" aria-pressed={sel === i} onClick={() => setSel(i)}>
                <Pix name={sel === i ? "folderOpen" : "folder"} size={24} />
                <span>{t.theme}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="os-sunken os-white flex-1 min-w-0 p-[2px]">
          <h3 className="ao-files-head">
            <Pix name="folderOpen" size={16} />
            {theme.theme}
          </h3>
          <ul aria-live="polite">
            {files.map(({ name, p }) => {
              const link = p ? linksOf(p)[0] : undefined;
              return (
                <li key={name} className="ao-file">
                  <div className="flex items-center gap-2 min-w-0">
                    <Pix name={p?.type === "App" ? "app" : p?.type === "Library" ? "library" : p?.type === "Tool" ? "tool" : "doc"} size={16} />
                    <span className="font-bold truncate">{link ? <Ext href={link.url}>{p!.name}</Ext> : name}</span>
                    {p && <span className="ml-auto flex-none text-[11px] text-[#7d6b95]">{yearOf(p)}</span>}
                  </div>
                  {p?.description && <p className="ao-file-desc">{p.description}</p>}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Win>
  );
};

// ── 6. New Message ──────────────────────────────────────────────────────────

const ADDRESS_BOOK: { label: string; sub: string; url: string; icon: IconName }[] = [
  { label: "GitHub", sub: "github.com/capevace", url: LINKS.github, icon: "terminal" },
  { label: "Research GitHub", sub: "github.com/mateffy", url: LINKS.githubOrg, icon: "terminal" },
  { label: "Mateffy Research", sub: "mateffy.org", url: LINKS.research, icon: "research" },
  { label: "immocore", sub: "immocore.com", url: LINKS.immocore, icon: "building" },
  { label: "Twitter", sub: "@capevace", url: LINKS.twitter, icon: "globe" },
];

const Mail: React.FC = () => {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const params = new URLSearchParams();
  if (subject) params.set("subject", subject);
  if (body) params.set("body", body);
  const qs = params.toString().replace(/\+/g, "%20");
  const href = `mailto:${LINKS.email}${qs ? `?${qs}` : ""}`;
  useWindowMessages("mail", (m) => m === "copy" && onCopy());
  const onCopy = () => {
    copyText(LINKS.email);
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };
  return (
    <Win
      id="mail"
      menu={["File", "Edit", "Insert", "Tools"]}
      bodyClassName="flex flex-col gap-[6px] p-[6px]"
      status={
        <>
          <Field className="flex-1">
            <span aria-live="polite">{copied ? "Address copied" : "Ready"}</span>
          </Field>
          <Field>Send opens your mail app</Field>
        </>
      }
    >
      <div className="flex flex-wrap gap-[4px]">
        <a href={href} className="os-btn font-bold">
          <Pix name="mail" size={16} /> Send
        </a>
        <button type="button" className="os-btn" onClick={onCopy}>
          {copied ? "Copied ✓" : "Copy address"}
        </button>
      </div>
      <div className="ao-mailgrid text-[12px]">
        <span className="ao-mail-label">To:</span>
        <div className="os-input flex items-center px-2 min-w-0">
          <span className="ao-recipient truncate">
            <span className="hidden sm:inline">
              {PERSON.name} &lt;{LINKS.email}&gt;
            </span>
            <span className="sm:hidden">{LINKS.email}</span>
          </span>
        </div>
        <label htmlFor="ao-subject" className="ao-mail-label">
          Subject:
        </label>
        <input
          id="ao-subject"
          className="os-input px-2 min-w-0"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Hello!"
        />
      </div>
      <label htmlFor="ao-body" className="sr-only">
        Message
      </label>
      <textarea
        id="ao-body"
        className="os-input os-scroll ao-textarea"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={`Hi ${PERSON.givenName},`}
        rows={5}
      />
      <fieldset className="ao-group mt-1">
        <legend>Address Book</legend>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-[4px]">
          {ADDRESS_BOOK.map((l) => (
            <li key={l.url}>
              <Ext href={l.url} className="ao-contact">
                <Pix name={l.icon} size={24} />
                <span className="min-w-0">
                  <span className="block font-bold truncate">{l.label}</span>
                  <span className="block text-[11px] text-[#5a4870] truncate">{l.sub}</span>
                </span>
              </Ext>
            </li>
          ))}
        </ul>
      </fieldset>
    </Win>
  );
};

// ── The window set ──────────────────────────────────────────────────────────

const AllClosed: React.FC = () => {
  const { hidden } = useWM();
  if (!WINDOWS.every((w) => hidden.has(w.id))) return null;
  return <p className="ao-empty">All windows are minimized. Use the taskbar or Start to bring one back.</p>;
};

const AboutWindows: React.FC = React.memo(() => {
  const stats = useAboutStats();
  const mgr = useMgr();
  const open = (id: WinId) => void mgr.open(id);
  const toProjects = () => mgr.s.navigate("/projects");
  return (
    <div className="ao-root relative mx-auto max-w-[1360px] px-4 md:px-8 pt-56 md:pt-60 pb-[150px]">
      <h1 className="sr-only">About {PERSON.name}</h1>
      <div className="ao-desktop">
        <div className="ao-area">
          <Readme projects={stats.projects} since={stats.codingSince} onOpen={open} onProjects={toProjects} />
          <Portrait />
          <SystemProps stats={stats} onClose={() => mgr.minimize("system")} />
          <SetupLog />
          <SideQuests />
          <Mail />
          <AllClosed />
        </div>
      </div>
    </div>
  );
});

// ── Page definition for the desktop ────────────────────────────────────────

const ADDRESS_LINKS = (): MenuEntry[] =>
  ADDRESS_BOOK.map((l) => ({ kind: "link", label: l.label, icon: l.icon, hint: l.sub, href: l.url }));

/** The /about window set and its taskbar: one button per topic */
export function useAboutPage(): PageDef {
  return useMemo(() => {
    const ids = WINDOWS.map((w) => w.id);
    const item = (label: string, icon: IconName, onSelect: () => void, hint?: string): MenuEntry => ({
      kind: "item",
      label,
      icon,
      hint,
      onSelect,
    });
    const winEl = (mgr: Manager, id: WinId) => mgr.els.get(id) ?? null;
    return {
      id: "about",
      windows: WINDOWS,
      initialOrder: [...ids.filter((id) => id !== "readme"), "readme"],
      groups: [
        {
          id: "me",
          label: PERSON.givenName,
          icon: "doc",
          windows: ["readme", "portrait", "system"],
          title: "About me, portrait and System Properties",
          menu: (mgr) => [
            item("About Me.txt", "doc", () => void mgr.open("readme")),
            item("portrait.webp", "image", () => void mgr.open("portrait")),
            { kind: "sep" },
            { kind: "title", label: "System Properties" },
            ...TABS.map((t) =>
              item(t.label, "computer", () => {
                mgr.send("system", { tab: t.id });
                void mgr.open("system", { focus: () => document.getElementById(`ao-tab-${t.id}`) });
              }),
            ),
          ],
        },
        {
          id: "log",
          label: "lukas.log",
          icon: "hourglass",
          windows: ["history"],
          title: "Setup Log: where I come from",
          menu: (mgr) => [
            { kind: "title", label: `Setup Log · since ${START}` },
            ...TIMELINE.map((e, i) =>
              item(SHORT[e.title] ?? e.title, KIND[e.kind].icon, () => {
                mgr.send("history", { entry: i });
                const entry = () => winEl(mgr, "history")?.querySelector<HTMLElement>(`[data-entry="${i}"]`) ?? null;
                void mgr.open("history", { target: entry });
              }, spanOf(e)),
            ),
          ],
        },
        {
          id: "quests",
          label: "Side Quests",
          icon: "folder",
          windows: ["quests"],
          title: "Side Quests: recurring themes, each with real projects",
          menu: (mgr) => [
            { kind: "title", label: "C:\\Lukas\\Side Quests" },
            ...THEMES.map((t, i) =>
              item(t.theme, "folder", () => {
                mgr.send("quests", { theme: i });
                void mgr.open("quests");
              }, String(t.projects.length)),
            ),
          ],
        },
        {
          id: "contact",
          label: "Contact",
          icon: "mail",
          windows: ["mail"],
          title: "New Message and links",
          menu: (mgr) => [
            item("New Message", "mail", () => void mgr.open("mail", { focus: () => document.getElementById("ao-subject") })),
            item(`Copy ${LINKS.email}`, "doc", () => {
              mgr.send("mail", "copy");
              void mgr.open("mail");
            }),
            { kind: "sep" },
            ...ADDRESS_LINKS(),
          ],
        },
      ],
      content: <AboutWindows />,
    };
  }, []);
}
