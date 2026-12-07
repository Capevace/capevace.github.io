// DIR, TREE, ATTRIB and VOL, formatted like Windows 98's COMMAND.COM.
import { padLeft, padRight, thousands } from "../io";
import { DRIVE_ROOT } from "../files/content";
import { hasSwitch, parseArgs } from "./args";
import { baseOf, DosError, hasWildcard, matchWild, parentOf, resolveDos, shortName, splitName, toDos } from "./paths";
import type { Command, DosContext } from "./types";

export const VOLUME = "MATEFFYOS";
export const SERIAL = "1998-0625";
export const BYTES_FREE = 13_371_337;

interface Entry {
  name: string;
  path: string;
  dir: boolean;
  size: number;
  mtime: Date;
  hidden: boolean;
}

const two = (n: number) => String(n).padStart(2, "0");
export const dosDate = (d: Date) => `${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getFullYear() % 100)}`;
export function dosTime(d: Date) {
  const h = d.getHours() % 12 || 12;
  return `${String(h).padStart(2)}:${two(d.getMinutes())}${d.getHours() < 12 ? "a" : "p"}`;
}

const volumeHeader = () => ` Volume in drive C is ${VOLUME}\n Volume Serial Number is ${SERIAL}\n`;

async function entries(ctx: DosContext, dir: string): Promise<Entry[]> {
  const out: Entry[] = [];
  for (const name of await ctx.fs.readdir(dir)) {
    const path = `${dir}/${name}`;
    const st = await ctx.fs.stat(path).catch(() => null);
    if (!st) continue;
    out.push({
      name,
      path,
      dir: st.isDirectory,
      size: st.isDirectory ? 0 : st.size,
      mtime: st.mtime,
      hidden: ctx.hidden.has(path) || name.startsWith("."),
    });
  }
  return out;
}

function dirLine(e: Entry, cols: number): string {
  const [base, ext] = splitName(shortName(e.name));
  const narrow = cols < 44;
  const name = narrow ? padRight(shortName(e.name), 12) : `${padRight(base, 8)} ${padRight(ext, 3)}`;
  const sizeW = narrow ? 10 : 14;
  const size = e.dir ? padRight(narrow ? "  <DIR>" : "   <DIR>", sizeW) : padLeft(thousands(e.size), sizeW);
  const line = `${name}${size}  ${dosDate(e.mtime)} ${dosTime(e.mtime)}`;
  return line.length + 1 + e.name.length <= cols ? `${line} ${e.name}` : line;
}

export const dir: Command = async (ctx, raw) => {
  const a = parseArgs(raw);
  const attr = a.switches.find((s) => s[0] === "A");
  const want = attr ? attr.slice(1).replace(":", "") : "";
  const showAll = !!attr;
  const bare = hasSwitch(a, "B");
  const wide = hasSwitch(a, "W");

  let path = await resolveDos(ctx.fs, ctx.state.cwd, a.params[0] ?? ".");
  let pattern = "*.*";
  const st = await ctx.fs.stat(path).catch(() => null);
  if (hasWildcard(baseOf(path)) || (st && !st.isDirectory)) {
    pattern = baseOf(path);
    path = parentOf(path);
  } else if (!st) {
    if (!bare) ctx.io.write("\n" + volumeHeader() + "\n");
    throw new DosError("File not found");
  }

  let list = (await entries(ctx, path)).filter((e) => matchWild(pattern, e.name));
  if (!showAll) list = list.filter((e) => !e.hidden);
  if (want.includes("H")) list = list.filter((e) => e.hidden);
  if (want.includes("D")) list = list.filter((e) => e.dir);
  if (want.includes("-D")) list = list.filter((e) => !e.dir);
  const showDots = path !== DRIVE_ROOT && pattern === "*.*" && !want.includes("H");
  if (showDots) {
    const self = await ctx.fs.stat(path);
    const dots: Entry[] = [".", ".."].map((n) => ({ name: n, path, dir: true, size: 0, mtime: self.mtime, hidden: false }));
    list = [...dots, ...list];
  }

  const cols = ctx.io.cols();
  if (bare) {
    ctx.io.write(list.filter((e) => e.name[0] !== ".").map((e) => e.name + "\n").join(""));
    return;
  }
  ctx.io.write("\n" + volumeHeader() + ` Directory of ${toDos(path)}\n\n`);
  if (!list.length) throw new DosError("File not found");

  if (wide) {
    const perLine = Math.max(1, Math.floor(cols / 16));
    const cells = list.map((e) => padRight(e.dir ? `[${shortName(e.name)}]` : shortName(e.name), 16));
    for (let i = 0; i < cells.length; i += perLine) ctx.io.write(cells.slice(i, i + perLine).join("").trimEnd() + "\n");
  } else {
    ctx.io.write(list.map((e) => dirLine(e, cols) + "\n").join(""));
  }
  const files = list.filter((e) => !e.dir);
  const bytes = files.reduce((s, e) => s + e.size, 0);
  ctx.io.write(
    `${padLeft(String(files.length), 9)} file(s) ${padLeft(thousands(bytes), 14)} bytes\n` +
      `${padLeft(String(list.length - files.length), 9)} dir(s)  ${padLeft(thousands(BYTES_FREE), 14)} bytes free\n`,
  );
};

export const tree: Command = async (ctx, raw) => {
  const a = parseArgs(raw);
  const withFiles = hasSwitch(a, "F");
  const ascii = hasSwitch(a, "A");
  const root = await resolveDos(ctx.fs, ctx.state.cwd, a.params[0] ?? ".");
  const [tee, last, pipe] = ascii ? ["+---", "\\---", "|   "] : ["├───", "└───", "│   "];
  ctx.io.write(`Directory PATH listing for Volume ${VOLUME}\nVolume Serial Number is ${SERIAL}\n`);
  ctx.io.write((root === DRIVE_ROOT ? "C:." : toDos(root)) + "\n");
  let dirs = 0;
  const walk = async (path: string, indent: string) => {
    const list = (await entries(ctx, path)).filter((e) => !e.hidden);
    const subdirs = list.filter((e) => e.dir);
    if (withFiles) {
      for (const f of list.filter((e) => !e.dir)) ctx.io.write(`${indent}${subdirs.length ? pipe : "    "}${f.name}\n`);
      if (list.some((e) => !e.dir)) ctx.io.write(`${indent}${subdirs.length ? pipe : ""}\n`);
    }
    for (let i = 0; i < subdirs.length; i++) {
      const isLast = i === subdirs.length - 1;
      ctx.io.write(`${indent}${isLast ? last : tee}${subdirs[i].name}\n`);
      dirs++;
      await walk(subdirs[i].path, indent + (isLast ? "    " : pipe));
    }
  };
  await walk(root, "");
  if (!dirs) ctx.io.write("No subfolders exist\n");
};

const SYSTEM_FILES = new Set([`${DRIVE_ROOT}/IO.SYS`, `${DRIVE_ROOT}/MSDOS.SYS`]);

export const attrib: Command = async (ctx, raw) => {
  const a = parseArgs(raw);
  const flags = a.params.filter((p) => /^[+-][RAHS]$/i.test(p)).map((p) => p.toUpperCase());
  const spec = a.params.find((p) => !/^[+-][RAHS]$/i.test(p)) ?? "*.*";
  const path = await resolveDos(ctx.fs, ctx.state.cwd, spec);
  const dirPath = hasWildcard(baseOf(path)) ? parentOf(path) : path;
  const st = await ctx.fs.stat(dirPath).catch(() => null);
  const list = st?.isDirectory
    ? (await entries(ctx, dirPath)).filter((e) => !e.dir && matchWild(hasWildcard(baseOf(path)) ? baseOf(path) : "*.*", e.name))
    : (await entries(ctx, parentOf(path))).filter((e) => e.path === path);
  if (!list.length) throw new DosError("File not found - " + spec.toUpperCase());
  for (const e of list) {
    if (flags.includes("+H")) ctx.hidden.add(e.path);
    if (flags.includes("-H")) ctx.hidden.delete(e.path);
    if (flags.length) continue;
    const sys = SYSTEM_FILES.has(e.path);
    const h = ctx.hidden.has(e.path) || e.name.startsWith(".");
    ctx.io.write(`  A  ${sys ? "S" : " "}${h ? "H" : " "}${sys ? "R" : " "}     ${toDos(e.path)}\n`);
  }
};

export const vol: Command = (ctx) => {
  ctx.io.write("\n" + volumeHeader() + "\n");
};
