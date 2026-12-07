// File and folder commands: CD, MD, RD, TYPE, COPY, DEL, REN, MOVE, DELTREE.
import { DRIVE_ROOT } from "../files/content";
import { need, parseArgs } from "./args";
import { baseOf, DosError, findEntry, hasWildcard, matchWild, parentOf, resolveDos, toDos } from "./paths";
import type { Command, DosContext } from "./types";

const isDir = async (ctx: DosContext, p: string) => (await ctx.fs.stat(p).catch(() => null))?.isDirectory ?? false;
const isFile = async (ctx: DosContext, p: string) => (await ctx.fs.stat(p).catch(() => null))?.isFile ?? false;
const hiddenName = (ctx: DosContext, p: string) => ctx.hidden.has(p) || baseOf(p).startsWith(".");

/** Files matching a DOS file spec (wildcards in the last part; a folder means all its files). */
export async function expandSpec(ctx: DosContext, spec: string, includeHidden = false): Promise<string[]> {
  const path = await resolveDos(ctx.fs, ctx.state.cwd, spec);
  let dir = path;
  let pattern = "*.*";
  if (hasWildcard(baseOf(path))) {
    dir = parentOf(path);
    pattern = baseOf(path);
  } else if (!(await isDir(ctx, path))) {
    return (await isFile(ctx, path)) ? [path] : [];
  }
  const names = await ctx.fs.readdir(dir).catch(() => [] as string[]);
  const out: string[] = [];
  for (const n of names) {
    const p = `${dir}/${n}`;
    if (!matchWild(pattern, n) || !(await isFile(ctx, p))) continue;
    if (!includeHidden && hiddenName(ctx, p)) continue;
    out.push(p);
  }
  return out;
}

export const cd: Command = async (ctx, raw) => {
  const arg = raw.trim();
  if (!arg) {
    ctx.io.write(toDos(ctx.state.cwd) + "\n");
    return;
  }
  const path = await resolveDos(ctx.fs, ctx.state.cwd, arg);
  if (!(await isDir(ctx, path))) throw new DosError("Invalid directory");
  ctx.state.cwd = path;
};

export const md: Command = async (ctx, raw) => {
  const a = parseArgs(raw);
  need(a, 1);
  const path = await resolveDos(ctx.fs, ctx.state.cwd, a.params[0]);
  if ((await ctx.fs.exists(path)) || !(await isDir(ctx, parentOf(path)))) throw new DosError("Unable to create directory");
  await ctx.fs.mkdir(path);
};

export const rd: Command = async (ctx, raw) => {
  const a = parseArgs(raw);
  need(a, 1);
  const path = await resolveDos(ctx.fs, ctx.state.cwd, a.params[0]);
  if (path === ctx.state.cwd || ctx.state.cwd.startsWith(path + "/"))
    throw new DosError(`Attempt to remove current directory - ${a.params[0].toUpperCase()}`);
  const empty = (await isDir(ctx, path)) && (await ctx.fs.readdir(path)).length === 0;
  if (!empty || path === DRIVE_ROOT) throw new DosError("Invalid path, not directory,\nor directory not empty");
  await ctx.fs.rm(path);
};

export const type: Command = async (ctx, raw) => {
  const a = parseArgs(raw);
  need(a, 1);
  for (const spec of a.params) {
    const path = await resolveDos(ctx.fs, ctx.state.cwd, spec);
    if (await isDir(ctx, path)) throw new DosError("Access denied");
    const files = hasWildcard(spec) ? await expandSpec(ctx, spec) : [path];
    if (!files.length || !(await isFile(ctx, files[0]))) throw new DosError("File not found - " + spec.toUpperCase());
    for (const f of files) {
      if (files.length > 1) ctx.io.write(`\n${baseOf(f)}\n\n`);
      const text = await ctx.fs.readFile(f);
      ctx.io.write(text.endsWith("\n") ? text : text + "\n");
    }
  }
};

/** COPY CON FILE.TXT: type lines until ^Z (Ctrl+Z or F6). */
async function copyCon(ctx: DosContext, dest: string) {
  const path = await resolveDos(ctx.fs, ctx.state.cwd, dest);
  let text = "";
  for (;;) {
    const line = await ctx.io.readLine("");
    if (line === null) return; // Ctrl+C cancels, nothing written
    const z = line.indexOf("^Z");
    if (z >= 0) {
      text += line.slice(0, z);
      break;
    }
    text += line + "\n";
  }
  await ctx.fs.writeFile(path, text);
  ctx.io.write("        1 file(s) copied\n");
}

async function copyOrMove(ctx: DosContext, raw: string, move: boolean) {
  const a = parseArgs(raw);
  need(a, 1);
  const [src, destSpec = "."] = a.params;
  if (!move && src.toUpperCase() === "CON") return copyCon(ctx, destSpec);
  const files = await expandSpec(ctx, src);
  if (!files.length) throw new DosError("File not found - " + src.toUpperCase());
  const dest = await resolveDos(ctx.fs, ctx.state.cwd, destSpec);
  const destIsDir = await isDir(ctx, dest);
  for (const f of files) {
    const target = destIsDir ? `${dest}/${baseOf(f)}` : dest;
    if (target === f) throw new DosError("File cannot be copied onto itself");
    if (move) {
      await ctx.fs.mv(f, target);
      if (ctx.hidden.delete(f)) ctx.hidden.add(target);
      ctx.io.write(`${toDos(f)} => ${toDos(target)} [ok]\n`);
    } else {
      await ctx.fs.cp(f, target);
      if (files.length > 1) ctx.io.write(baseOf(f).toUpperCase() + "\n");
    }
  }
  if (!move) ctx.io.write(`${String(files.length).padStart(9)} file(s) copied\n`);
}

export const copy: Command = (ctx, raw) => copyOrMove(ctx, raw, false);
export const move: Command = (ctx, raw) => copyOrMove(ctx, raw, true);

export const del: Command = async (ctx, raw) => {
  const a = parseArgs(raw);
  need(a, 1);
  const spec = a.params[0];
  const path = await resolveDos(ctx.fs, ctx.state.cwd, spec);
  const all = /^\*(\.\*)?$/.test(baseOf(path)) || (await isDir(ctx, path));
  if (all) {
    ctx.io.write("All files in directory will be deleted!\nAre you sure (Y/N)?");
    const key = (await ctx.io.readKey()).toUpperCase();
    ctx.io.write((key >= " " ? key : "") + "\n");
    if (key !== "Y") return;
  }
  const files = await expandSpec(ctx, spec);
  if (!files.length) throw new DosError("File not found");
  for (const f of files) {
    await ctx.fs.rm(f);
    ctx.hidden.delete(f);
  }
};

export const ren: Command = async (ctx, raw) => {
  const a = parseArgs(raw);
  need(a, 2);
  const from = await resolveDos(ctx.fs, ctx.state.cwd, a.params[0]);
  const newName = a.params[1].toUpperCase();
  const dir = parentOf(from);
  if (!(await ctx.fs.exists(from)) || /[\\/:]/.test(newName) || (await findEntry(ctx.fs, dir, newName)))
    throw new DosError("Duplicate file name or file not found");
  const to = `${dir}/${newName}`;
  await ctx.fs.mv(from, to);
  if (ctx.hidden.delete(from)) ctx.hidden.add(to);
};

export const deltree: Command = async (ctx, raw) => {
  const a = parseArgs(raw);
  need(a, 1);
  const path = await resolveDos(ctx.fs, ctx.state.cwd, a.params[0]);
  if (!(await ctx.fs.exists(path))) return;
  if (path === DRIVE_ROOT || ctx.state.cwd.startsWith(path)) throw new DosError("Cannot delete the current directory");
  const kind = (await isDir(ctx, path)) ? "directory" : "file";
  ctx.io.write(`Delete ${kind} "${a.params[0]}" and all its subdirectories? [yn] `);
  const key = (await ctx.io.readKey()).toLowerCase();
  ctx.io.write((key >= " " ? key : "") + "\n");
  if (key !== "y") return;
  ctx.io.write(`Deleting ${a.params[0]}...\n`);
  await ctx.fs.rm(path, { recursive: true, force: true });
};
