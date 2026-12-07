// The one taskbar of the MateffyOS desktop: Start, one button per group of
// the current page (project categories on /projects, topics on /about) with
// an upward menu, and the tray. Windows minimize into their group's button.
import React, { useCallback, useState } from "react";
import { Menu } from "./Menu";
import { Pix } from "./pix";
import { useMgr, useWM, type MenuEntry, type PageDef, type TaskGroup } from "./wm";

const Caret: React.FC = () => (
  <svg width="7" height="4" viewBox="0 0 7 4" shapeRendering="crispEdges" aria-hidden="true" className="os-caret flex-none">
    <path d="M3 0h1v1h1v1h1v1h1v1H0V3h1V2h1V1h1z" fill="currentColor" />
  </svg>
);

const GroupButton: React.FC<{
  def: PageDef;
  g: TaskGroup;
  open: boolean;
  onMenu: (id: string, el: HTMLElement) => void;
}> = ({ def, g, open, onMenu }) => {
  const { mgr, hidden, active } = useWM();
  const key = mgr.buttonKey(def.id, g.id);
  const shown = g.windows.filter((w) => !hidden.has(w)).length;
  const min = g.windows.length - shown;
  const on = open || (!!active && g.windows.includes(active) && !hidden.has(active));
  const state = [
    g.count != null ? `${g.count} ${g.countNoun ?? "projects"}` : null,
    g.windows.length ? `${shown} window${shown === 1 ? "" : "s"} open` : null,
    min ? `${min} minimized` : null,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <li className="flex flex-none lg:flex-1 lg:min-w-0 lg:max-w-[184px]">
      <button
        ref={(el) => mgr.registerButton(key, el)}
        type="button"
        className="os-btn os-task !h-[28px] w-full !px-[6px]"
        data-on={on || undefined}
        aria-haspopup={g.menu ? "menu" : undefined}
        aria-expanded={g.menu ? open : undefined}
        aria-controls={g.menu && open ? `os-menu-${g.id}` : undefined}
        aria-pressed={g.menu ? undefined : on}
        aria-label={`${g.label}${state ? `: ${state}` : ""}`}
        title={`${g.title}${state ? ` (${state})` : ""}`}
        onClick={(e) => (g.menu ? onMenu(g.id, e.currentTarget) : g.windows[0] && mgr.toggle(g.windows[0]))}
      >
        <Pix name={g.icon} size={16} />
        <span className="os-task-label hidden lg:inline">{g.label}</span>
        {g.count != null && <span className="os-task-count">{g.count}</span>}
        {g.windows.length > 0 && (
          <span className="os-pips" aria-hidden="true">
            {g.windows.map((w) => (
              <i key={w} data-min={hidden.has(w) || undefined} />
            ))}
          </span>
        )}
        {g.menu && <Caret />}
      </button>
    </li>
  );
};

export const Taskbar: React.FC<{
  def: PageDef;
  start: { entries: () => MenuEntry[]; header: React.ReactNode };
  barRef: React.Ref<HTMLElement>;
  year: React.ReactNode;
  /** the desktop assistant's tray icon */
  assistant?: React.ReactNode;
}> = ({ def, start, barRef, year, assistant }) => {
  const mgr = useMgr();
  const [menu, setMenu] = useState<{ id: string; el: HTMLElement } | null>(null);
  const toggleMenu = useCallback(
    (id: string, el: HTMLElement) => setMenu((m) => (m?.id === id ? null : { id, el })),
    [],
  );
  const close = useCallback((refocus: boolean) => {
    setMenu((m) => {
      if (refocus) m?.el.focus();
      return null;
    });
  }, []);
  const group = menu && menu.id !== "start" ? def.groups.find((g) => g.id === menu.id) : null;

  return (
    <nav
      ref={barRef}
      aria-label="Taskbar"
      className="os-taskbar os-taskbar-fixed z-[300] flex items-center gap-[3px] p-[3px] h-[36px]"
    >
      <button
        type="button"
        className="os-btn os-start flex-none !h-[28px] !px-2 font-bold"
        aria-haspopup="menu"
        aria-expanded={menu?.id === "start"}
        aria-controls={menu?.id === "start" ? "os-menu-start" : undefined}
        data-on={menu?.id === "start" || undefined}
        onClick={(e) => toggleMenu("start", e.currentTarget)}
      >
        <Pix name="sun" size={16} />
        Start
      </button>
      <span
        aria-hidden="true"
        className="mx-[2px] h-[26px] w-[2px] flex-none border-l border-[#9583ad] border-r border-r-[#fffaff]"
      />
      <ul className="os-tasks flex flex-1 min-w-0 gap-[3px] overflow-x-auto" aria-label="Windows">
        {def.groups.map((g) => (
          <GroupButton key={`${def.id}:${g.id}`} def={def} g={g} open={menu?.id === g.id} onMenu={toggleMenu} />
        ))}
      </ul>
      <div className="os-field-thin flex-none flex items-center gap-2 h-[28px] pl-[3px] pr-2 sm:pr-3 text-[11px]">
        {assistant}
        {def.tray}
        {year}
      </div>

      {menu?.id === "start" && (
        <Menu
          id="os-menu-start"
          anchor={menu.el}
          label="Start"
          band
          header={start.header}
          entries={start.entries()}
          className="w-[290px] max-w-[calc(100vw-40px)]"
          onClose={close}
        />
      )}
      {group?.menu && menu && (
        <Menu
          key={group.id}
          id={`os-menu-${group.id}`}
          anchor={menu.el}
          label={group.label}
          entries={group.menu(mgr)}
          className="w-[300px] max-w-[calc(100vw-40px)]"
          onClose={close}
        />
      )}
    </nav>
  );
};
