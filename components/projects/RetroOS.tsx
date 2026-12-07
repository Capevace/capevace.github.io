// MateffyOS /projects: the window set for the shared desktop (components/os).
// Featured projects are draggable windows in a loose three-column layout, the
// full list lives in an "All Projects" explorer, and the taskbar has one
// button per project category with an upward menu of its projects.
// Static by design: dragging writes to the DOM only while a pointer is down.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArtMotionToggle, ProjectArt } from "./art";
import {
  type Project,
  type ProjectData,
  type ProjectFilterState,
  copyText,
  hash,
  languageOf,
  languagesOf,
  linksOf,
  monthOf,
  slugOf,
  techOf,
  typeOf,
  useProjectData,
  useProjectFilters,
  yearOf,
} from "./shared";
import { projectsData } from "../../data/projects";
import { Pix, type IconName } from "../os/pix";
import { OSWindow } from "../os/Window";
import { zoomOf } from "../os/anim";
import { isDesktop, useMgr, useWM, useWindowMessages, type Manager, type MenuEntry, type PageDef, type WinMeta } from "../os/wm";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const EXPLORER = "explorer";

const TYPE_ICON: Record<string, IconName> = {
  Library: "library",
  Tool: "tool",
  App: "app",
  Experiment: "experiment",
  Research: "research",
  Plugin: "plugin",
  "Self Hostable": "server",
};
const iconOf = (p: Project): IconName => TYPE_ICON[typeOf(p)] ?? "doc";

// ── Window layout ───────────────────────────────────────────────────────────

type Pos = { fx: number; y: number };
const COLS = 3;

/** Rough height of a featured window before it can be measured */
const estimateHeight = (p: Project) => {
  const descLines = Math.ceil((p.description?.length ?? 0) / 52);
  const snippetLines = p.video ? 11 : p.snippet ? p.snippet.split("\n").length + 1 : 0;
  return 30 + 18 + descLines * 20 + 210 + 16 + 54 + snippetLines * 18 + 46 + 28;
};

/**
 * Loose masonry: each window drops into the shortest column with a little
 * seeded jitter sideways and vertically, so neighbours overlap a bit like a
 * real, slightly messy desktop. Deterministic for SSR.
 */
const layoutWindows = (projects: Project[], heights: number[]) => {
  const bottoms = Array(COLS).fill(0) as number[];
  const pos = projects.map((p, i): Pos => {
    const seed = slugOf(p);
    const c = bottoms.indexOf(Math.min(...bottoms));
    const jx = (hash(seed, 11) - 0.5) * 0.045;
    const fx = Math.min(1, Math.max(0, (c / (COLS - 1)) * 0.94 + 0.03 + jx));
    const y =
      bottoms[c] === 0 ? Math.round(8 + hash(seed, 12) * 56) : bottoms[c] + Math.round(-20 + hash(seed, 13) * 40);
    bottoms[c] = y + heights[i];
    return { fx, y };
  });
  return { pos, height: Math.max(...bottoms) + 24 };
};

const LinkButtons: React.FC<{ project: Project; className?: string }> = ({ project, className = "" }) => {
  const links = linksOf(project);
  if (!links.length) return null;
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {links.map((l) => (
        <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="os-btn">
          <Pix name={l.kind === "site" ? "globe" : l.kind === "github" ? "terminal" : "doc"} size={16} />
          <span>{l.kind === "github" ? "Source" : l.label}</span>
        </a>
      ))}
    </div>
  );
};

/** Bash snippets get a prompt on each new command (not on `\` continuations) */
const SnippetLines: React.FC<{ snippet: string; lang?: string }> = ({ snippet, lang }) => {
  const lines = snippet.split("\n");
  const shell = !lang || lang === "bash" || lang === "sh";
  return (
    <pre className="pb-1">
      {lines.map((line, i) => {
        const cont = i > 0 && lines[i - 1].trimEnd().endsWith("\\");
        return (
          <div key={i}>
            {shell && <span className="text-[#ff7ae0] select-none">{cont ? "  " : "$ "}</span>}
            <span className={shell ? "" : "text-[#f6e3ff]"}>{line}</span>
          </div>
        );
      })}
    </pre>
  );
};

const FILE_EXT: Record<string, string> = { php: "php", ts: "ts", rust: "rs", bash: "sh", js: "js" };

// ── Featured project window ─────────────────────────────────────────────────

const ProjectWindow: React.FC<{
  project: Project;
  pos: Pos;
  copied: boolean;
  onCopy: (id: string, text: string) => void;
}> = React.memo(({ project: p, pos, copied, onCopy }) => {
  const id = slugOf(p);
  const lang = languagesOf(p);
  const ext = FILE_EXT[p.snippetLang ?? "bash"] ?? p.snippetLang;

  return (
    <OSWindow id={id} bounded style={{ "--fx": pos.fx, "--y": `${pos.y}px` } as React.CSSProperties}>
      <div className="flex flex-col gap-3 px-[9px] pt-3 pb-3">
        <p className="text-[13px] leading-[1.55] text-[#2b1a40]">{p.description}</p>

        <div className="os-sunken bg-[#1e1433] p-[2px]">
          <ProjectArt project={p} aspect={2} title className="block w-full aspect-[2/1] h-auto" />
        </div>

        {p.video ? (
          <div className="os-sunken bg-black p-[2px]">
            <video
              className="block w-full aspect-video h-auto bg-black"
              src={p.video.src}
              poster={p.video.poster}
              controls
              playsInline
              preload="none"
              aria-label={p.video.label}
            />
          </div>
        ) : p.install && (
          <div className="os-sunken os-term p-[2px]">
            <div className="flex items-center justify-between px-2 h-[20px] bg-[#2b1a44] text-[10px] text-[#b9a2d4]">
              <span>{p.snippet ? `usage.${ext}` : "install.sh"}</span>
              <span aria-live="polite" className={copied ? "text-[#ffd36e]" : ""}>
                {copied ? "copied ✓" : "click to copy"}
              </span>
            </div>
            <div className="px-[10px] py-2">
              <button
                type="button"
                className="os-copy"
                onClick={() => onCopy(id, p.install!)}
                aria-label={`Copy install command: ${p.install}`}
              >
                <span className="text-[#ff7ae0] select-none">$</span>
                <span className="flex-1 break-all text-[#ffd7a3]">{p.install}</span>
                <span className="select-none text-[10px] leading-[18px] text-[#b9a2d4]">{copied ? "✓" : "⧉"}</span>
              </button>
              {p.snippet && (
                <>
                  <div className="text-[#8f78ad] select-none mt-1"># usage</div>
                  <SnippetLines snippet={p.snippet} lang={p.snippetLang} />
                </>
              )}
            </div>
          </div>
        )}

        <LinkButtons project={p} />
      </div>

      <div className="mt-auto flex gap-[2px] text-[11px] text-[#3d2c55]">
        <span className="os-field-thin px-2 py-[3px] flex-1 truncate">{typeOf(p)}</span>
        <span className="os-field-thin px-2 py-[3px] truncate">{lang.join(", ") || techOf(p)[0] || "—"}</span>
        <span className="os-field-thin px-2 py-[3px]">
          {monthOf(p)} {yearOf(p)}
        </span>
        {!!p.stars && <span className="os-field-thin px-2 py-[3px]">★ {p.stars}</span>}
      </div>
    </OSWindow>
  );
});

// ── Explorer ────────────────────────────────────────────────────────────────

type SortKey = "name" | "date" | "type" | "lang" | "stars";
const COLUMNS: { key: SortKey; label: string; className: string }[] = [
  { key: "name", label: "Name", className: "" },
  { key: "date", label: "Date", className: "w-[92px]" },
  { key: "type", label: "Type", className: "w-[108px]" },
  { key: "lang", label: "Language", className: "w-[104px]" },
  { key: "stars", label: "Stars", className: "w-[66px]" },
];

const sortValue = (p: Project, k: SortKey): string | number => {
  switch (k) {
    case "name":
      return p.name.toLowerCase();
    case "date":
      return p.date;
    case "type":
      return typeOf(p);
    case "lang":
      return languageOf(p);
    case "stars":
      return p.stars ?? -1;
  }
};

const SortArrow: React.FC<{ dir: "asc" | "desc" }> = ({ dir }) => (
  <svg width="7" height="4" viewBox="0 0 7 4" shapeRendering="crispEdges" aria-hidden="true" className="flex-none">
    {dir === "asc" ? (
      <path d="M3 0h1v1h1v1h1v1h1v1H0V3h1V2h1V1h1z" fill="#1e1433" />
    ) : (
      <path d="M0 0h7v1H6v1H5v1H4v1H3V3H2V2H1V1H0z" fill="#1e1433" />
    )}
  </svg>
);

const TreeNode: React.FC<{
  label: string;
  count?: number;
  pressed: boolean;
  open?: boolean;
  onClick: () => void;
}> = ({ label, count, pressed, open, onClick }) => (
  <button type="button" className="os-tree-node" aria-pressed={pressed} onClick={onClick}>
    <Pix name={open || pressed ? "folderOpen" : "folder"} size={16} />
    <span>{label}</span>
    {count != null && <span className={pressed ? "opacity-80" : "text-[#7d6b95]"}>({count})</span>}
  </button>
);

const TreeGroup: React.FC<{
  label: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}> = ({ label, open, onToggle, children }) => (
  <li>
    <button type="button" className="os-tree-node !pl-0" aria-expanded={open} onClick={onToggle}>
      <span className="os-plus" aria-hidden="true">
        {open ? "−" : "+"}
      </span>
      <Pix name={open ? "folderOpen" : "folder"} size={16} />
      <span>{label}</span>
    </button>
    {open && <ul>{children}</ul>}
  </li>
);

const EmptyFolder: React.FC<{ q: string; onReset: () => void }> = ({ q, onReset }) => (
  <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3 p-6 text-center">
    <Pix name="folder" size={40} />
    <p className="text-[12px] text-[#3d2c55]">
      This folder is empty.
      {q && (
        <>
          <br />
          Nothing matches “{q}”.
        </>
      )}
    </p>
    <button type="button" className="os-btn" onClick={onReset}>
      Show all projects
    </button>
  </div>
);

const DetailsPane: React.FC<{
  project: Project | null;
  count: number;
  path: string[];
  onOpen: (id: string) => void;
}> = ({ project: p, count, path, onOpen }) => {
  if (!p)
    return (
      <div className="flex h-full flex-col gap-3 p-4 text-[12px]">
        <div className="flex items-center gap-3">
          <Pix name="folderOpen" size={32} />
          <div>
            <div className="font-bold">{path[path.length - 1]}</div>
            <div className="text-[#5a4870]">{count} object(s)</div>
          </div>
        </div>
        <p className="text-[#5a4870] leading-[1.6]">
          Select an item to view its description. Bold items have their own window on the desktop; double-click to
          open them.
        </p>
      </div>
    );
  return (
    <div className="flex flex-col gap-3 p-3 text-[12px] sm:flex-row xl:flex-col">
      <div className="os-sunken p-[2px] bg-[#1e1433] sm:w-[240px] xl:w-auto flex-none self-start xl:self-stretch">
        <ProjectArt project={p} aspect={16 / 9} className="block w-full aspect-[16/9] h-auto" />
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex items-center gap-2">
          <Pix name={iconOf(p)} size={24} />
          <h4 className="font-bold text-[14px] leading-tight">{p.name}</h4>
        </div>
        <p className="leading-[1.6] text-[#2b1a40]">{p.description}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-[2px] text-[11px]">
          <dt className="text-[#7d6b95]">Type</dt>
          <dd>{typeOf(p)}</dd>
          <dt className="text-[#7d6b95]">Date</dt>
          <dd>
            {monthOf(p)} {yearOf(p)}
          </dd>
          <dt className="text-[#7d6b95]">Tech</dt>
          <dd>{techOf(p).join(", ") || "—"}</dd>
          {!!p.stars && (
            <>
              <dt className="text-[#7d6b95]">Stars</dt>
              <dd>★ {p.stars}</dd>
            </>
          )}
        </dl>
        <LinkButtons project={p} className="mt-1" />
        {p.featured && (
          <button type="button" className="os-btn self-start" onClick={() => onOpen(slugOf(p))}>
            <Pix name="app" size={16} /> Open window
          </button>
        )}
      </div>
    </div>
  );
};

/** Messages the taskbar sends to the explorer */
export type ExplorerMsg = { type: "select"; id: string } | { type: "filter"; value: string };

const Explorer: React.FC<{ data: ProjectData; filter: ProjectFilterState }> = ({ data, filter }) => {
  const { filters, update, reset, filtered, isFiltered } = filter;
  const mgr = useMgr();
  const onOpen = (id: string) => void mgr.open(id);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "date", dir: "desc" });
  const [selected, setSelected] = useState<string | null>(null);
  const [open, setOpen] = useState({ year: true, type: true, lang: false });
  const tableRef = useRef<HTMLTableSectionElement>(null);
  const [reveal, setReveal] = useState<string | null>(null);

  // From the taskbar category menus: select a project / open a category
  useWindowMessages(EXPLORER, (msg) => {
    const m = msg as ExplorerMsg;
    if (m.type === "filter") {
      update({ q: "", type: m.value, lang: null, year: null });
      setSelected(null);
    } else {
      if (!filtered.some((p) => slugOf(p) === m.id)) reset();
      setSelected(m.id);
      setReveal(m.id);
    }
  });

  // Scroll the selected row into view inside its pane (not the page) and focus it
  useEffect(() => {
    if (!reveal) return;
    setReveal(null);
    const root = mgr.els.get(EXPLORER);
    const btn = [...(root?.querySelectorAll<HTMLElement>(`[data-row-id="${reveal}"]`) ?? [])].find((b) => b.offsetParent);
    if (!btn) return;
    const pane = btn.closest<HTMLElement>(".os-rows");
    if (pane) {
      const z = zoomOf(pane);
      const y = (btn.getBoundingClientRect().top - pane.getBoundingClientRect().top) / z + pane.scrollTop;
      pane.scrollTop = y - pane.clientHeight / 2;
    }
    btn.focus({ preventScroll: true });
  }, [reveal, mgr]);

  const rows = useMemo(() => {
    const out = [...filtered];
    const m = sort.dir === "asc" ? 1 : -1;
    out.sort((a, b) => {
      const va = sortValue(a, sort.key);
      const vb = sortValue(b, sort.key);
      if (va < vb) return -m;
      if (va > vb) return m;
      return b.date.localeCompare(a.date);
    });
    return out;
  }, [filtered, sort]);

  const sel = selected ? (data.all.find((p) => slugOf(p) === selected) ?? null) : null;

  const toggleSort = (key: SortKey) =>
    setSort((s) =>
      s.key === key
        ? { key, dir: s.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "date" || key === "stars" ? "desc" : "asc" },
    );

  const onRowKey = (e: React.KeyboardEvent, i: number, p: Project) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = i + (e.key === "ArrowDown" ? 1 : -1);
      const btn = tableRef.current?.querySelectorAll<HTMLButtonElement>("[data-row]")[next];
      if (btn) {
        btn.focus();
        setSelected(slugOf(rows[next]));
      }
    } else if (e.key === "Enter" && p.featured && selected === slugOf(p)) {
      e.preventDefault();
      onOpen(slugOf(p));
    }
  };

  const path = [
    "Projects",
    filters.year && `By year › ${filters.year}`,
    filters.type && `By type › ${filters.type}`,
    filters.lang && `By language › ${filters.lang}`,
    filters.q && `Search “${filters.q}”`,
  ].filter(Boolean) as string[];

  // Single-choice dropdown used instead of the tree on small screens
  const dropValue = filters.year
    ? `year:${filters.year}`
    : filters.type
      ? `type:${filters.type}`
      : filters.lang
        ? `lang:${filters.lang}`
        : "";
  const onDrop = (v: string) => {
    const i = v.indexOf(":");
    const k = v.slice(0, i);
    const val = v.slice(i + 1);
    update({
      type: k === "type" ? val : null,
      lang: k === "lang" ? val : null,
      year: k === "year" ? parseInt(val, 10) : null,
    });
  };

  const details = <DetailsPane project={sel} count={filtered.length} path={path} onOpen={onOpen} />;

  return (
    <OSWindow id={EXPLORER} className="relative">

      {/* Toolbar: up, address, search */}
      <div className="flex items-center gap-2 px-[6px] py-[6px] border-b border-[#9583ad] shadow-[0_1px_0_#fffaff]">
        <button type="button" className="os-btn flex-none" onClick={reset} disabled={!isFiltered} title="Back to all projects">
          <span aria-hidden="true">↑</span> Up
        </button>
        <div className="hidden md:flex items-center gap-2 flex-1 min-w-0">
          <span className="text-[12px] text-[#5a4870]">Address</span>
          <div className="os-input flex items-center gap-2 flex-1 min-w-0 px-2">
            <Pix name="folderOpen" size={16} />
            <span className="truncate text-[12px]">{path.join(" › ")}</span>
          </div>
        </div>
        <label className="os-input flex items-center gap-2 px-2 flex-1 min-w-0 md:flex-none md:w-[240px]">
          <Pix name="search" size={16} />
          <span className="sr-only">Search projects</span>
          <input
            type="search"
            value={filters.q}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="Search projects…"
            className="w-full min-w-0 bg-transparent outline-none text-[12px]"
          />
          {filters.q && (
            <button
              type="button"
              onClick={() => update({ q: "" })}
              className="text-[14px] leading-none px-1 text-[#5a4870] hover:text-[#1e1433]"
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </label>
      </div>

      {/* Small screens: the folder tree becomes a dropdown */}
      <div className="md:hidden flex items-center gap-2 px-[6px] pt-[6px]">
        <label htmlFor="os-folder" className="text-[12px] text-[#5a4870]">
          Folder
        </label>
        <div className="relative flex-1 min-w-0">
          <select
            id="os-folder"
            value={dropValue}
            onChange={(e) => onDrop(e.target.value)}
            className="os-input w-full pl-2 pr-7"
          >
            <option value="">All projects ({data.all.length})</option>
            <optgroup label="By year">
              {data.facets.years.map(([y, n]) => (
                <option key={y} value={`year:${y}`}>
                  {y} ({n})
                </option>
              ))}
            </optgroup>
            <optgroup label="By type">
              {data.facets.types.map(([t, n]) => (
                <option key={t} value={`type:${t}`}>
                  {t} ({n})
                </option>
              ))}
            </optgroup>
            <optgroup label="By language">
              {data.facets.langs.map(([l, n]) => (
                <option key={l} value={`lang:${l}`}>
                  {l} ({n})
                </option>
              ))}
            </optgroup>
          </select>
          <span className="os-raised pointer-events-none absolute right-[2px] top-[2px] bottom-[2px] w-[20px] flex items-center justify-center">
            <SortArrow dir="desc" />
          </span>
        </div>
      </div>

      <div className="flex gap-[6px] p-[6px] md:h-[520px]">
        {/* Folder tree */}
        <nav
          aria-label="Folders"
          className="hidden md:block os-sunken os-white os-scroll os-tree w-[200px] lg:w-[214px] flex-none overflow-auto p-[6px]"
        >
          <TreeNode label="Projects" count={data.all.length} pressed={!isFiltered} open onClick={reset} />
          <ul>
            <TreeGroup label="By year" open={open.year} onToggle={() => setOpen((o) => ({ ...o, year: !o.year }))}>
              {data.facets.years.map(([y, n]) => (
                <li key={y}>
                  <TreeNode
                    label={String(y)}
                    count={n}
                    pressed={filters.year === y}
                    onClick={() => update({ year: filters.year === y ? null : y })}
                  />
                </li>
              ))}
            </TreeGroup>
            <TreeGroup label="By type" open={open.type} onToggle={() => setOpen((o) => ({ ...o, type: !o.type }))}>
              {data.facets.types.map(([t, n]) => (
                <li key={t}>
                  <TreeNode
                    label={t}
                    count={n}
                    pressed={filters.type === t}
                    onClick={() => update({ type: filters.type === t ? null : t })}
                  />
                </li>
              ))}
            </TreeGroup>
            <TreeGroup label="By language" open={open.lang} onToggle={() => setOpen((o) => ({ ...o, lang: !o.lang }))}>
              {data.facets.langs.map(([l, n]) => (
                <li key={l}>
                  <TreeNode
                    label={l}
                    count={n}
                    pressed={filters.lang === l}
                    onClick={() => update({ lang: filters.lang === l ? null : l })}
                  />
                </li>
              ))}
            </TreeGroup>
          </ul>
        </nav>

        {/* Details view (md+) */}
        <div className="hidden md:flex flex-1 min-w-0 flex-col gap-[6px]">
          <div className="os-rows os-sunken os-white os-scroll flex-1 min-h-0 overflow-auto p-[2px]">
            {rows.length ? (
              <table className="os-table">
                <caption className="sr-only">Projects, sortable by column</caption>
                <thead>
                  <tr>
                    {COLUMNS.map((c) => (
                      <th
                        key={c.key}
                        scope="col"
                        className={c.className}
                        aria-sort={sort.key === c.key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                      >
                        <button
                          type="button"
                          className={`os-th ${c.key === "stars" ? "!justify-end" : ""}`}
                          onClick={() => toggleSort(c.key)}
                        >
                          <span>{c.label}</span>
                          {sort.key === c.key && <SortArrow dir={sort.dir} />}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody ref={tableRef}>
                  {rows.map((p, i) => {
                    const id = slugOf(p);
                    const isSel = selected === id;
                    return (
                      <tr
                        key={id}
                        aria-selected={isSel}
                        className={isSel ? "os-sel" : ""}
                        onClick={() => setSelected(id)}
                        onDoubleClick={() => p.featured && onOpen(id)}
                      >
                        <td>
                          <button
                            type="button"
                            data-row={i}
                            data-row-id={id}
                            className="os-rowbtn"
                            onClick={() => setSelected(id)}
                            onKeyDown={(e) => onRowKey(e, i, p)}
                            aria-pressed={isSel}
                          >
                            <Pix name={iconOf(p)} size={16} />
                            <span className={p.featured ? "font-bold" : ""}>{p.name}</span>
                          </button>
                        </td>
                        <td>
                          {monthOf(p)} {yearOf(p)}
                        </td>
                        <td>{typeOf(p)}</td>
                        <td>{languageOf(p)}</td>
                        <td className="text-right tabular-nums">{p.stars ? `★ ${p.stars}` : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <EmptyFolder q={filters.q} onReset={reset} />
            )}
          </div>
          <div className="xl:hidden os-sunken os-white os-scroll h-[184px] flex-none overflow-auto">{details}</div>
        </div>

        <aside aria-label="Details" className="hidden xl:block os-sunken os-white os-scroll w-[300px] flex-none overflow-auto">
          {details}
        </aside>

        {/* Small screens: simple list */}
        <div className="md:hidden os-sunken os-white flex-1 min-w-0 p-[2px]">
          {rows.length ? (
            <ul aria-label="Projects">
              {rows.map((p) => {
                const id = slugOf(p);
                const isSel = selected === id;
                return (
                  <li key={id} className="border-b border-dotted border-[#d8cde4] last:border-0">
                    <button
                      type="button"
                      data-row-id={id}
                      aria-expanded={isSel}
                      onClick={() => setSelected(isSel ? null : id)}
                      className={`flex w-full items-center gap-2 px-2 py-[8px] text-left text-[12px] ${
                        isSel ? "bg-[#7a2fc0] text-white" : ""
                      }`}
                    >
                      <Pix name={iconOf(p)} size={16} />
                      <span className={`flex-1 truncate ${p.featured ? "font-bold" : ""}`}>{p.name}</span>
                      <span className={`flex-none text-[11px] ${isSel ? "text-white/80" : "text-[#7d6b95]"}`}>
                        {typeOf(p)} · {yearOf(p)}
                      </span>
                    </button>
                    {isSel && (
                      <div className="px-3 pt-2 pb-3 bg-[#f6f0fb]">
                        <p className="text-[12.5px] leading-[1.55]">{p.description}</p>
                        <p className="mt-2 text-[11px] text-[#5a4870]">
                          {techOf(p).join(", ")}
                          {p.stars ? ` · ★ ${p.stars}` : ""}
                        </p>
                        <LinkButtons project={p} className="mt-3" />
                        {p.featured && (
                          <button type="button" className="os-btn mt-2" onClick={() => onOpen(id)}>
                            <Pix name="app" size={16} /> Open window
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyFolder q={filters.q} onReset={reset} />
          )}
        </div>
      </div>

      {/* Status bar */}
      <div className="flex gap-[2px] text-[11px] text-[#3d2c55]">
        <span className="os-field-thin px-2 py-[3px] w-[120px] sm:w-[150px] flex-none" aria-live="polite">
          {filtered.length} object(s)
        </span>
        <span className="os-field-thin px-2 py-[3px] flex-1 min-w-0 truncate">
          {isFiltered ? `of ${data.all.length} · ${path.slice(1).join(" · ")}` : `${data.featured.length} featured on the desktop`}
        </span>
        <span className="os-field-thin px-2 py-[3px] hidden sm:block truncate max-w-[40%]">
          {sel ? sel.name : "No selection"}
        </span>
      </div>
    </OSWindow>
  );
};

// ── Desktop shortcut while the explorer is minimized ───────────────────────

const ExplorerShortcut: React.FC = () => {
  const { hidden, mgr } = useWM();
  if (!hidden.has(EXPLORER)) return null;
  return (
    <button
      type="button"
      onClick={() => void mgr.open(EXPLORER)}
      className="os-desk-icon absolute left-0 top-0 z-[5] flex w-[96px] flex-col items-center gap-1 p-1 text-[12px]"
    >
      <Pix name="folder" size={40} />
      <span className="os-icon-label px-1">All Projects</span>
    </button>
  );
};

// ── The window set ──────────────────────────────────────────────────────────

const ProjectsWindows: React.FC<{ data: ProjectData }> = React.memo(({ data }) => {
  const { featured, all } = data;
  const mgr = useMgr();
  const filter = useProjectFilters(all, true);
  const ids = useMemo(() => featured.map(slugOf), [featured]);
  const [copied, setCopied] = useState<string | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Window heights: estimated for SSR, measured on the client (again on resize).
  // Minimized windows keep their size, so closing one never moves the others.
  const [heights, setHeights] = useState<number[]>(() => featured.map(estimateHeight));
  const layout = useMemo(() => layoutWindows(featured, heights), [featured, heights]);

  useIsoLayoutEffect(() => {
    const measure = () => {
      if (!isDesktop()) return;
      setHeights((prev) => {
        const next = ids.map((id, i) => mgr.els.get(id)?.offsetHeight || prev[i]);
        return next.every((h, i) => h === prev[i]) ? prev : next;
      });
    };
    measure();
    document.fonts?.ready.then(measure);
    let t: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(measure, 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(t);
    };
  }, [ids, mgr]);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const onCopy = React.useCallback((id: string, text: string) => {
    copyText(text);
    setCopied(id);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(null), 1600);
  }, []);

  return (
    <div className="px-4 md:px-8 pt-56 md:pt-60 pb-32">
      <div className="mx-auto max-w-[1320px]">
        <h1 className="sr-only">Projects</h1>
        <div
          className="os-area"
          style={{ "--area-h": `${layout.height}px` } as React.CSSProperties}
          aria-label="Featured project windows"
          role="region"
        >
          {featured.map((p, i) => (
            <ProjectWindow key={ids[i]} project={p} pos={layout.pos[i]} copied={copied === ids[i]} onCopy={onCopy} />
          ))}
        </div>
        <div className="relative mt-6 lg:mt-10 min-h-[120px]">
          <ExplorerShortcut />
          <Explorer data={data} filter={filter} />
        </div>
      </div>
    </div>
  );
});

// ── Page definition for the desktop ────────────────────────────────────────

const groupOf = (type: string) => `type-${type.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

/** The /projects window set and its taskbar: one button per category */
export function useProjectsPage(): PageDef {
  const raw = useProjectData(projectsData);
  // useProjectData returns a fresh wrapper object every render: keep one per
  // data set, or every desktop render would re-render all project windows
  const data = useMemo(() => raw, [raw.all, raw.featured, raw.facets]); // eslint-disable-line react-hooks/exhaustive-deps
  return useMemo(() => {
    const { all, featured, facets } = data;
    const windows: WinMeta[] = [
      { id: EXPLORER, title: "All Projects", short: "All Projects", icon: "folderOpen", group: EXPLORER },
      ...featured.map((p) => ({ id: slugOf(p), title: p.name, short: p.name, icon: iconOf(p), group: groupOf(typeOf(p)) })),
    ];
    const ids = featured.map(slugOf);
    const categoryMenu = (type: string) => (mgr: Manager): MenuEntry[] => {
      const items = all.filter((p) => typeOf(p) === type);
      return [
        { kind: "title", label: `${type} · ${items.length}` },
        ...items.map(
          (p): MenuEntry => ({
            kind: "item",
            label: p.name,
            icon: iconOf(p),
            bold: !!p.featured,
            mark: p.featured ? "★" : undefined,
            hint: String(yearOf(p)),
            onSelect: () => {
              const id = slugOf(p);
              if (p.featured) void mgr.open(id);
              else {
                mgr.send(EXPLORER, { type: "select", id } satisfies ExplorerMsg);
                const row = () =>
                  [...(mgr.els.get(EXPLORER)?.querySelectorAll<HTMLElement>(`[data-row-id="${id}"]`) ?? [])].find(
                    (b) => b.offsetParent,
                  ) ?? null;
                void mgr.open(EXPLORER, { focus: row });
              }
            },
          }),
        ),
        { kind: "sep" },
        {
          kind: "item",
          label: `Show all in All Projects`,
          icon: "folderOpen",
          onSelect: () => {
            mgr.send(EXPLORER, { type: "filter", value: type } satisfies ExplorerMsg);
            void mgr.open(EXPLORER);
          },
        },
      ];
    };
    return {
      id: "projects",
      windows,
      initialOrder: [EXPLORER, ...ids.slice(1), ids[0]].filter(Boolean),
      groups: [
        { id: EXPLORER, label: "All Projects", icon: "folderOpen", count: all.length, windows: [EXPLORER], title: "All Projects explorer" },
        ...facets.types.map(([type, n]) => ({
          id: groupOf(type),
          label: type,
          icon: TYPE_ICON[type] ?? ("doc" as IconName),
          count: n,
          windows: featured.filter((p) => typeOf(p) === type).map(slugOf),
          title: `${type}: ${n} projects`,
          menu: categoryMenu(type),
        })),
      ],
      tray: <ArtMotionToggle compact />,
      content: <ProjectsWindows data={data} />,
    };
  }, [data]);
}
