// MateffyOS /research: the window set for the shared desktop (components/os).
// Everything Mátéffy Software Research has published on mateffy.org, as a
// little research library: the Library explorer (all publications, filed by
// type and topic, with a summary pane), a Reader that shows the opening of the
// selected article and its contents before handing off to mateffy.org, the
// thesis as a dot-matrix printout on green-bar paper, and a Lab Notebook
// about the lab itself. Every title links out to the real article.
// Static by design: no idle animation.
import React, { useMemo, useRef, useState } from "react";
import {
  LAB,
  PUBLICATIONS,
  RESEARCH_SITE,
  THESIS,
  THESIS_META,
  THESIS_PDF,
  TYPES,
  type Publication,
  type PubType,
  fileOf,
  formatDate,
  pubUrl,
  readMinutes,
  yearOfPub,
} from "./researchData";
import { PERSON } from "../about/aboutData";
import { Pix, type IconName } from "../os/pix";
import { Ext, Field, SlotWin } from "../os/parts";
import { useMgr, useWM, useWindowMessages, type Manager, type MenuEntry, type PageDef, type WinMeta } from "../os/wm";
import "./research.css";

// ── Windows ─────────────────────────────────────────────────────────────────

type WinId = "library" | "reader" | "thesis" | "lab";

const WINDOWS: (WinMeta & { id: WinId })[] = [
  { id: "library", title: "C:\\Research\\Publications", short: "Library", icon: "library", group: "library" },
  { id: "reader", title: "Reader", short: "Reader", icon: "doc", group: "reader" },
  { id: "thesis", title: "Print Preview - data-wizard-thesis.pdf", short: "Thesis printout", icon: "printer", group: "thesis" },
  { id: "lab", title: "Lab Notebook - mateffy.org", short: "Lab Notebook", icon: "notebook", group: "lab" },
];

const TYPE_ICON: Record<PubType, IconName> = { Article: "doc", Project: "tool", Thesis: "printer" };
const typeLabel = (t: PubType) => TYPES.find((x) => x.type === t)!.label;
const countOf = (t: PubType) => PUBLICATIONS.filter((p) => p.type === t).length;

/** Topics shared by at least two publications (the Library's topic folders) */
const TOPICS = (() => {
  const m = new Map<string, number>();
  for (const p of PUBLICATIONS) for (const t of p.topics) m.set(t, (m.get(t) ?? 0) + 1);
  return [...m].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
})();

const YEARS = PUBLICATIONS.map(yearOfPub);
const FIRST_YEAR = Math.min(...YEARS);
const LAST_YEAR = Math.max(...YEARS);
const TOTAL_WORDS = PUBLICATIONS.reduce((n, p) => n + p.words, 0);

type Filter = { kind: "all" } | { kind: "type"; type: PubType } | { kind: "topic"; topic: string };
type LibraryMsg = { filter: Filter };

const matches = (p: Publication, f: Filter) =>
  f.kind === "all" ? true : f.kind === "type" ? p.type === f.type : p.topics.includes(f.topic);
const filterLabel = (f: Filter) =>
  f.kind === "all" ? "All publications" : f.kind === "type" ? TYPES.find((t) => t.type === f.type)!.plural : f.topic;

const Chip: React.FC<{ children: React.ReactNode }> = ({ children }) => <span className="rs-chip">{children}</span>;

// ── 1. Library ──────────────────────────────────────────────────────────────

const Library: React.FC<{
  selected: string;
  onSelect: (slug: string) => void;
  onRead: (slug: string) => void;
}> = ({ selected, onSelect, onRead }) => {
  const [filter, setFilter] = useState<Filter>({ kind: "all" });
  useWindowMessages("library", (m) => setFilter((m as LibraryMsg).filter));
  const rows = PUBLICATIONS.filter((p) => matches(p, filter));
  const sel = PUBLICATIONS.find((p) => p.slug === selected) ?? PUBLICATIONS[0];
  const listRef = useRef<HTMLDivElement>(null);

  const onRowKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = i + (e.key === "ArrowDown" ? 1 : -1);
      const btn = listRef.current?.querySelectorAll<HTMLButtonElement>("[data-row]")[next];
      if (btn && rows[next]) {
        btn.focus();
        onSelect(rows[next].slug);
      }
    }
  };
  const isOn = (f: Filter) => JSON.stringify(f) === JSON.stringify(filter);
  // a render helper, not a component: declared in render it would remount
  const node = (f: Filter, label: string, count: number, icon?: IconName) => (
    <button type="button" className="os-tree-node" aria-pressed={isOn(f)} onClick={() => setFilter(f)}>
      <Pix name={icon ?? (isOn(f) ? "folderOpen" : "folder")} size={16} />
      <span>{label}</span>
      <span className={isOn(f) ? "opacity-80" : "text-[#7d6b95]"}>({count})</span>
    </button>
  );

  return (
    <SlotWin
      id="library"
      slot="rs-slot-library"
      bodyClassName="flex flex-col"
      menu={["File", "Edit", "View", "Favorites", "Help"]}
      status={
        <>
          <Field className="w-[118px] flex-none">{rows.length} object(s)</Field>
          <Field className="flex-1">
            {sel.words.toLocaleString("en-US")} words · ~{readMinutes(sel)} min read
          </Field>
          <Field className="hidden sm:block">mateffy.org</Field>
        </>
      }
    >
      <div className="flex items-center gap-2 px-[6px] py-[5px] border-y border-[#9583ad] shadow-[0_1px_0_#fffaff,inset_0_1px_0_#fffaff]">
        <span className="text-[12px] text-[#5a4870] hidden sm:inline">Address</span>
        <div className="os-input flex items-center gap-2 flex-1 min-w-0 px-2 h-[24px]">
          <Pix name="globe" size={16} />
          <span className="truncate text-[12px]">
            mateffy.org/publications{filter.kind === "all" ? "" : ` › ${filterLabel(filter)}`}
          </span>
        </div>
        <Ext href={`${RESEARCH_SITE}/publications`} className="os-btn !h-[24px] !min-h-0 text-[12px] hidden sm:inline-flex">
          Go
        </Ext>
      </div>

      <div className="flex gap-[6px] p-[6px] min-h-0">
        <nav aria-label="Folders" className="hidden md:block os-sunken os-white os-tree rs-tree flex-none p-[6px]">
          {node({ kind: "all" }, "Publications", PUBLICATIONS.length, "library")}
          <ul>
            {TYPES.map((t) => (
              <li key={t.type}>
                {node({ kind: "type", type: t.type }, t.plural, countOf(t.type))}
              </li>
            ))}
          </ul>
          <p className="rs-tree-title">Topics</p>
          <ul>
            {TOPICS.map(([topic, n]) => (
              <li key={topic}>
                {node({ kind: "topic", topic }, topic, n)}
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex-1 min-w-0 flex flex-col gap-[6px]">
          {/* small screens: the folders as a select */}
          <label className="md:hidden flex items-center gap-2 text-[12px]">
            <span className="text-[#5a4870]">Show</span>
            <select
              className="os-input flex-1 min-w-0 h-[24px] px-1"
              value={filter.kind === "all" ? "all" : filter.kind === "type" ? `type:${filter.type}` : `topic:${filter.topic}`}
              onChange={(e) => {
                const v = e.target.value;
                setFilter(
                  v === "all"
                    ? { kind: "all" }
                    : v.startsWith("type:")
                      ? { kind: "type", type: v.slice(5) as PubType }
                      : { kind: "topic", topic: v.slice(6) },
                );
              }}
            >
              <option value="all">All publications ({PUBLICATIONS.length})</option>
              {TYPES.map((t) => (
                <option key={t.type} value={`type:${t.type}`}>
                  {t.plural} ({countOf(t.type)})
                </option>
              ))}
              {TOPICS.map(([topic, n]) => (
                <option key={topic} value={`topic:${topic}`}>
                  Topic: {topic} ({n})
                </option>
              ))}
            </select>
          </label>

          <div ref={listRef} className="os-sunken os-white os-scroll rs-rows overflow-auto p-[2px]">
            <table className="os-table">
              <caption className="sr-only">Publications on mateffy.org, newest first</caption>
              <thead>
                <tr>
                  <th scope="col">
                    <span className="os-th !cursor-default">Name</span>
                  </th>
                  <th scope="col" className="w-[92px] hidden sm:table-cell">
                    <span className="os-th !cursor-default">Type</span>
                  </th>
                  <th scope="col" className="w-[96px]">
                    <span className="os-th !cursor-default">Date</span>
                  </th>
                  <th scope="col" className="w-[58px] hidden sm:table-cell lg:hidden xl:table-cell">
                    <span className="os-th !cursor-default !justify-end">Read</span>
                  </th>
                  <th scope="col" className="w-[30px]">
                    <span className="os-th !cursor-default !justify-center" title="Open on mateffy.org">
                      <span className="sr-only">Link</span>↗
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p, i) => {
                  const isSel = p.slug === sel.slug;
                  return (
                    <tr
                      key={p.slug}
                      aria-selected={isSel}
                      className={isSel ? "os-sel" : ""}
                      onClick={() => onSelect(p.slug)}
                      onDoubleClick={() => onRead(p.slug)}
                    >
                      <td>
                        <button
                          type="button"
                          data-row={i}
                          className="os-rowbtn"
                          aria-pressed={isSel}
                          onClick={() => onSelect(p.slug)}
                          onKeyDown={(e) => onRowKey(e, i)}
                          title={p.title}
                        >
                          <Pix name={TYPE_ICON[p.type]} size={16} />
                          <span>{p.short}</span>
                        </button>
                      </td>
                      <td className="hidden sm:table-cell">{typeLabel(p.type).replace(" write-up", "")}</td>
                      <td className="tabular-nums">{p.date}</td>
                      <td className="hidden sm:table-cell lg:hidden xl:table-cell text-right tabular-nums">{readMinutes(p)} min</td>
                      <td className="!px-0 text-center">
                        <Ext href={pubUrl(p)} className="rs-rowlink" label={`Read “${p.title}” on mateffy.org (opens in a new tab)`}>
                          ↗
                        </Ext>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* summary pane of the selected publication */}
          <article className="os-sunken os-white rs-preview" aria-live="polite" aria-labelledby="rs-preview-title">
            <div className="flex items-start gap-3">
              <span className="rs-doc-icon" aria-hidden="true">
                <Pix name={TYPE_ICON[sel.type]} size={32} />
              </span>
              <div className="min-w-0 flex-1">
                <h3 id="rs-preview-title" className="rs-preview-title">
                  <Ext href={pubUrl(sel)}>{sel.title}</Ext>
                </h3>
                <p className="rs-preview-meta">
                  {typeLabel(sel.type)} · {formatDate(sel.date)} · ~{readMinutes(sel)} min read
                </p>
              </div>
            </div>
            <p className="rs-preview-text">{sel.summary}</p>
            <ul className="flex flex-wrap gap-[6px] mt-[10px]" aria-label="Topics">
              {sel.topics.map((t) => (
                <li key={t}>
                  <Chip>{t}</Chip>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap justify-end gap-[6px] mt-[10px]">
              <button type="button" className="os-btn" onClick={() => onRead(sel.slug)}>
                <Pix name="doc" size={16} /> Open in Reader
              </button>
              <Ext href={pubUrl(sel)} className="os-btn font-bold" label={`Read “${sel.short}” on mateffy.org (opens in a new tab)`}>
                <Pix name="globe" size={16} /> mateffy.org ↗
              </Ext>
            </div>
          </article>
        </div>
      </div>
    </SlotWin>
  );
};

// ── 2. Reader ───────────────────────────────────────────────────────────────

const Reader: React.FC<{ selected: string; onSelect: (slug: string) => void }> = ({ selected, onSelect }) => {
  const i = Math.max(0, PUBLICATIONS.findIndex((p) => p.slug === selected));
  const p = PUBLICATIONS[i];
  const go = (d: number) => onSelect(PUBLICATIONS[(i + d + PUBLICATIONS.length) % PUBLICATIONS.length].slug);
  return (
    <SlotWin
      id="reader"
      slot="rs-slot-reader"
      bodyClassName="flex flex-col"
      status={
        <>
          <Field className="flex-1 min-w-0">{fileOf(p)}</Field>
          <Field className="tabular-nums">
            {i + 1} / {PUBLICATIONS.length}
          </Field>
          <Field className="hidden sm:block tabular-nums">{p.words.toLocaleString("en-US")} words</Field>
        </>
      }
    >
      <div className="flex items-center gap-[3px] px-[4px] py-[4px]" role="toolbar" aria-label="Reader">
        <button type="button" className="os-btn" onClick={() => go(-1)} aria-label="Previous publication">
          ◀ <span className="hidden sm:inline">Prev</span>
        </button>
        <button type="button" className="os-btn" onClick={() => go(1)} aria-label="Next publication">
          <span className="hidden sm:inline">Next</span> ▶
        </button>
        <span className="mx-[3px] h-[22px] w-[2px] flex-none border-l border-[#9583ad] border-r border-r-[#fffaff]" aria-hidden="true" />
        <span className="os-input rs-fontbox hidden sm:flex" aria-hidden="true">
          Georgia
        </span>
        <span className="os-input rs-fontbox rs-fontbox-size hidden sm:flex" aria-hidden="true">
          11
        </span>
        <span className="flex-1" />
        <Ext href={pubUrl(p)} className="os-btn font-bold" label={`Open “${p.short}” on mateffy.org (opens in a new tab)`}>
          <Pix name="globe" size={16} /> Open ↗
        </Ext>
      </div>
      <div className="rs-ruler" aria-hidden="true" />
      <div className="os-sunken rs-desk mx-[2px] mb-[2px] p-[10px] sm:p-[16px]">
        <article className="rs-paper" aria-labelledby="rs-reader-title" aria-live="polite">
          <p className="rs-kicker">
            {typeLabel(p.type)} · {formatDate(p.date)}
          </p>
          <h3 id="rs-reader-title" className="rs-title">
            {p.title}
          </h3>
          <p className="rs-byline">
            {PERSON.nameAccented} · Mátéffy Software Research · ~{readMinutes(p)} min read
          </p>
          <div className="rs-body">
            {p.opening.map((t, k) => (
              <p key={k}>{t}</p>
            ))}
          </div>
          <div className="rs-contents">
            <h4>In this {p.type === "Thesis" ? "thesis" : "article"}</h4>
            <ol>
              {p.sections.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
          <div className="rs-continue">
            <Ext href={pubUrl(p)} className="os-btn rs-continue-btn font-bold" label={`Continue reading “${p.short}” on mateffy.org (opens in a new tab)`}>
              Continue reading on mateffy.org ↗
            </Ext>
            {p.links?.map((l) => (
              <Ext key={l.url} href={l.url} className="rs-related">
                {l.label} ↗
              </Ext>
            ))}
          </div>
        </article>
      </div>
    </SlotWin>
  );
};

// ── 3. Thesis printout ──────────────────────────────────────────────────────

const ThesisPrint: React.FC = () => {
  const upper = THESIS_META.full.toUpperCase();
  const chapters = THESIS.sections.map((s) => s.replace(/^\d+\.\s*/, ""));
  return (
    <SlotWin
      id="thesis"
      slot="rs-slot-thesis"
      bodyClassName="flex flex-col"
      status={
        <>
          <Field className="flex-1">LPT1: ready</Field>
          <Field>Draft quality</Field>
          <Field className="hidden sm:block">80 col</Field>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-[4px] px-[4px] py-[4px]" role="toolbar" aria-label="Print preview">
        <Ext href={THESIS_PDF} className="os-btn font-bold" label="Download the full thesis as PDF from mateffy.org (opens in a new tab)">
          <Pix name="printer" size={16} /> Full thesis (PDF) ↗
        </Ext>
        <Ext href={pubUrl(THESIS)} className="os-btn" label="Read the thesis summary on mateffy.org (opens in a new tab)">
          Summary article ↗
        </Ext>
      </div>
      <div className="os-sunken rs-feed mx-[2px] mb-[2px]">
        <div className="rs-greenbar">
          <div className="rs-print" aria-labelledby="rs-thesis-title">
            <p className="rs-print-head" aria-hidden="true">
              <span>MATEFFY.ORG</span>
              <span>{THESIS_META.kind.toUpperCase()}</span>
              <span>PAGE 1</span>
            </p>
            <h3 id="rs-thesis-title" className="rs-print-title">
              {upper}
            </h3>
            <p className="rs-print-center">
              {PERSON.name.toUpperCase()}
              <br />
              {THESIS_META.school.toUpperCase()}
              <br />
              SUBMITTED {THESIS_META.submitted}
            </p>
            <h4 className="rs-print-h">ABSTRACT</h4>
            {THESIS.opening.map((t, k) => (
              <p key={k} className="rs-print-p">
                {t}
              </p>
            ))}
            <h4 className="rs-print-h">CONTENTS</h4>
            <ol className="rs-print-toc">
              {chapters.map((c, k) => (
                <li key={c}>
                  <span className="sr-only">
                    Chapter {k + 1}: {c}
                  </span>
                  <span aria-hidden="true">
                    {k + 1}. {c}
                  </span>
                </li>
              ))}
            </ol>
            <p className="rs-print-end" aria-hidden="true">
              - - - - - - - - - - - - - - - TEAR HERE - - - - - - - - - - - - - - -
            </p>
          </div>
        </div>
      </div>
    </SlotWin>
  );
};

// ── 4. Lab Notebook ─────────────────────────────────────────────────────────

const LabNotebook: React.FC<{ onFilter: (f: Filter) => void }> = ({ onFilter }) => {
  const perYear = useMemo(() => {
    const out: [number, Publication[]][] = [];
    for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) out.push([y, PUBLICATIONS.filter((p) => yearOfPub(p) === y)]);
    return out;
  }, []);
  const max = Math.max(...perYear.map(([, ps]) => ps.length));
  return (
    <SlotWin
      id="lab"
      slot="rs-slot-lab"
      bodyClassName="flex flex-col"
      status={
        <>
          <Field className="flex-1">Entry No. {PUBLICATIONS.length}</Field>
          <Field>
            {FIRST_YEAR}–{LAST_YEAR}
          </Field>
        </>
      }
    >
      <div className="os-sunken rs-notebook m-[2px]">
        <div className="rs-graph">
          <p className="rs-nb-date">LAB NOTEBOOK · {LAB.name}</p>
          <h3 className="rs-nb-title">{LAB.headline}</h3>
          <blockquote className="rs-nb-quote">
            <p>{LAB.intro}</p>
            <footer>
              More on <Ext href={RESEARCH_SITE}>mateffy.org</Ext>
            </footer>
          </blockquote>

          <h4 className="rs-nb-h">Research areas</h4>
          <ul className="rs-nb-list">
            {LAB.areas.map((a) => (
              <li key={a.title}>
                <Ext href={a.url} className="rs-nb-link">
                  {a.title}
                </Ext>
                <span> — {a.text}</span>
              </li>
            ))}
          </ul>

          <h4 className="rs-nb-h">Fig. 1 — publications per year</h4>
          <figure className="rs-fig">
            <ol className="rs-bars" aria-label="Publications per year">
              {perYear.map(([y, ps]) => (
                <li key={y}>
                  <span className="sr-only">
                    {y}: {ps.length} publication{ps.length === 1 ? "" : "s"}
                  </span>
                  <span className="rs-bar" aria-hidden="true" style={{ "--h": ps.length / max } as React.CSSProperties}>
                    {ps.length > 0 && <b>{ps.length}</b>}
                  </span>
                  <span className="rs-bar-y" aria-hidden="true">
                    '{String(y).slice(2)}
                  </span>
                </li>
              ))}
            </ol>
            <figcaption>
              {PUBLICATIONS.length} publications, {Math.round(TOTAL_WORDS / 1000)}k words.{" "}
              {TYPES.map((t, k) => (
                <React.Fragment key={t.type}>
                  {k > 0 && ", "}
                  <button type="button" className="rs-nb-inline" onClick={() => onFilter({ kind: "type", type: t.type })}>
                    {countOf(t.type)} {t.label.toLowerCase()}
                    {countOf(t.type) === 1 ? "" : "s"}
                  </button>
                </React.Fragment>
              ))}
              .
            </figcaption>
          </figure>

          <h4 className="rs-nb-h">Also see</h4>
          <ul className="flex flex-wrap gap-[6px]">
            {LAB.pages.map((l) => (
              <li key={l.url}>
                <Ext href={l.url} className="os-btn rs-nb-btn">
                  <Pix name={l.url.includes("github") ? "terminal" : "globe"} size={16} />
                  {l.label}
                </Ext>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SlotWin>
  );
};

// ── The window set ──────────────────────────────────────────────────────────

const AllClosed: React.FC = () => {
  const { hidden } = useWM();
  if (!WINDOWS.every((w) => hidden.has(w.id))) return null;
  return <p className="ao-empty pg-empty">All windows are minimized. Use the taskbar or Start to bring one back.</p>;
};

type ReaderMsg = { select: string };

const ResearchWindows: React.FC = React.memo(() => {
  const mgr = useMgr();
  const [selected, setSelected] = useState(PUBLICATIONS[0].slug);
  useWindowMessages("reader", (m) => setSelected((m as ReaderMsg).select));
  const read = (slug: string) => {
    setSelected(slug);
    void mgr.open("reader");
  };
  const filter = (f: Filter) => {
    mgr.send("library", { filter: f } satisfies LibraryMsg);
    void mgr.open("library");
  };
  return (
    <div className="ao-root rs-root relative mx-auto max-w-[1360px] px-4 md:px-8 pt-56 md:pt-60 pb-[150px]">
      <h1 className="sr-only">Research by {PERSON.name}: publications of Mátéffy Software Research</h1>
      <div className="pg-area rs-area">
        <div className="pg-col rs-col-a">
          <Library selected={selected} onSelect={setSelected} onRead={read} />
          <Reader selected={selected} onSelect={setSelected} />
        </div>
        <div className="pg-col rs-col-b">
          <LabNotebook onFilter={filter} />
          <ThesisPrint />
        </div>
        <AllClosed />
      </div>
    </div>
  );
});

// ── Page definition for the desktop ────────────────────────────────────────

/** The /research window set and its taskbar */
export function useResearchPage(): PageDef {
  return useMemo(() => {
    const readItem = (mgr: Manager, p: Publication): MenuEntry => ({
      kind: "item",
      label: p.short,
      icon: TYPE_ICON[p.type],
      hint: p.date.slice(0, 4),
      onSelect: () => {
        mgr.send("reader", { select: p.slug } satisfies ReaderMsg);
        void mgr.open("reader");
      },
    });
    const filterItem = (mgr: Manager, f: Filter, label: string, n: number, icon: IconName = "folder"): MenuEntry => ({
      kind: "item",
      label,
      icon,
      hint: String(n),
      onSelect: () => {
        mgr.send("library", { filter: f } satisfies LibraryMsg);
        void mgr.open("library");
      },
    });
    return {
      id: "research",
      windows: WINDOWS,
      initialOrder: ["thesis", "lab", "reader", "library"],
      groups: [
        {
          id: "library",
          label: "Library",
          icon: "library",
          count: PUBLICATIONS.length,
          countNoun: "publications",
          windows: ["library"],
          title: "Library: every publication on mateffy.org",
          menu: (mgr) => [
            { kind: "title", label: "C:\\Research\\Publications" },
            filterItem(mgr, { kind: "all" }, "All publications", PUBLICATIONS.length, "library"),
            ...TYPES.map((t) => filterItem(mgr, { kind: "type", type: t.type }, t.plural, countOf(t.type))),
            { kind: "sep" },
            { kind: "title", label: "Topics" },
            ...TOPICS.map(([topic, n]) => filterItem(mgr, { kind: "topic", topic }, topic, n)),
          ],
        },
        {
          id: "reader",
          label: "Reader",
          icon: "doc",
          windows: ["reader"],
          title: "Reader: open a publication",
          menu: (mgr) =>
            TYPES.flatMap((t, k): MenuEntry[] => [
              ...(k > 0 ? [{ kind: "sep" } as MenuEntry] : []),
              { kind: "title", label: `${t.plural} · ${countOf(t.type)}` },
              ...PUBLICATIONS.filter((p) => p.type === t.type).map((p) => readItem(mgr, p)),
            ]),
        },
        {
          id: "thesis",
          label: "Thesis",
          icon: "printer",
          windows: ["thesis"],
          title: "The Data Wizard thesis, as a printout",
          menu: (mgr) => [
            { kind: "item", label: "Print preview", icon: "printer", onSelect: () => void mgr.open("thesis") },
            { kind: "link", label: "Full thesis (PDF)", icon: "doc", hint: "mateffy.org", href: THESIS_PDF },
            { kind: "link", label: "Summary article", icon: "globe", hint: "mateffy.org", href: pubUrl(THESIS) },
          ],
        },
        {
          id: "lab",
          label: "Lab Notebook",
          icon: "notebook",
          windows: ["lab"],
          title: "Lab Notebook: about Mátéffy Software Research",
          menu: (mgr) => [
            { kind: "item", label: "Lab Notebook", icon: "notebook", onSelect: () => void mgr.open("lab") },
            { kind: "sep" },
            { kind: "title", label: "Research areas" },
            ...LAB.areas.map((a): MenuEntry => ({ kind: "link", label: a.title, icon: "research", href: a.url })),
            { kind: "sep" },
            ...LAB.pages.map(
              (l): MenuEntry => ({ kind: "link", label: l.label, icon: l.url.includes("github") ? "terminal" : "globe", href: l.url }),
            ),
          ],
        },
      ],
      content: <ResearchWindows />,
    };
  }, []);
}
