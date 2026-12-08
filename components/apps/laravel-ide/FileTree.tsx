// The project's files as a folder tree (folders first), plus a read-only
// summary of vendor/.
import React, { useMemo } from "react";

type Node = { name: string; path: string; dir: boolean; children: Node[] };

function build(paths: string[]): Node[] {
  const root: Node = { name: "", path: "", dir: true, children: [] };
  for (const p of paths) {
    const parts = p.split("/");
    let cur = root;
    parts.forEach((part, i) => {
      const path = parts.slice(0, i + 1).join("/");
      const dir = i < parts.length - 1;
      let next = cur.children.find((c) => c.name === part && c.dir === dir);
      if (!next) {
        next = { name: part, path, dir, children: [] };
        cur.children.push(next);
      }
      cur = next;
    });
  }
  const sort = (n: Node) => {
    n.children.sort((a, b) => (a.dir !== b.dir ? (a.dir ? -1 : 1) : a.name.localeCompare(b.name)));
    n.children.forEach(sort);
  };
  sort(root);
  return root.children;
}

type Props = {
  paths: string[];
  current: string | null;
  modified: (path: string) => boolean;
  expanded: Set<string>;
  vendor: string[];
  onToggle: (dir: string) => void;
  onOpen: (path: string) => void;
};

export function FileTree({ paths, current, modified, expanded, vendor, onToggle, onOpen }: Props) {
  const tree = useMemo(() => build(paths), [paths]);
  const rows: React.ReactNode[] = [];
  const walk = (nodes: Node[], depth: number) => {
    for (const n of nodes) {
      const open = n.dir && expanded.has(n.path);
      rows.push(
        <button
          key={(n.dir ? "d:" : "f:") + n.path}
          type="button"
          role="treeitem"
          aria-expanded={n.dir ? open : undefined}
          aria-selected={!n.dir && n.path === current}
          className={`lv-row${n.dir ? " lv-row-dir" : ""}${!n.dir && n.path === current ? " lv-row-on" : ""}`}
          style={{ paddingLeft: 4 + depth * 12 }}
          title={n.path}
          onClick={() => (n.dir ? onToggle(n.path) : onOpen(n.path))}
        >
          <span className={`lv-ico ${n.dir ? (open ? "lv-ico-open" : "lv-ico-dir") : iconFor(n.name)}`} aria-hidden />
          <span className="lv-row-name">{n.name}</span>
          {!n.dir && modified(n.path) && <span className="lv-dot" title="Changed" />}
        </button>,
      );
      if (open) walk(n.children, depth + 1);
    }
  };
  walk(tree, 0);

  const vOpen = expanded.has("vendor");
  return (
    <div className="lv-tree os-scroll" role="tree" aria-label="Project files">
      {rows}
      <button type="button" role="treeitem" aria-expanded={vOpen} className="lv-row lv-row-dir lv-row-vendor" style={{ paddingLeft: 4 }} onClick={() => onToggle("vendor")} title="Composer packages (read-only)">
        <span className={`lv-ico ${vOpen ? "lv-ico-open" : "lv-ico-dir"}`} aria-hidden />
        <span className="lv-row-name">vendor</span>
        <span className="lv-row-note">{vendor.length} packages</span>
      </button>
      {vOpen &&
        vendor.map((v) => (
          <div key={v} className="lv-row lv-row-pkg" style={{ paddingLeft: 16 }}>
            <span className="lv-ico lv-ico-pkg" aria-hidden />
            <span className="lv-row-name">{v}</span>
          </div>
        ))}
    </div>
  );
}

function iconFor(name: string) {
  if (name.endsWith(".blade.php")) return "lv-ico-blade";
  if (name.endsWith(".php") || name === "artisan") return "lv-ico-php";
  if (name.endsWith(".css")) return "lv-ico-css";
  if (/\.(sqlite|db)$/.test(name)) return "lv-ico-db";
  if (name.startsWith(".env") || name.endsWith(".json") || name.endsWith(".lock")) return "lv-ico-cfg";
  return "lv-ico-file";
}
