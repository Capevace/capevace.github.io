// DOS paths on top of the Unix file system: C:\ is /mnt/c, lookups ignore
// case and accept 8.3 short names (MYDOCU~1 for "My Documents").
import type { IFileSystem } from "just-bash/browser";
import { DRIVE_ROOT } from "../files/content";

export class DosError extends Error {}

const VALID_83 = /^[A-Z0-9_\-!#$%&'(){}@^`~]{1,8}(\.[A-Z0-9_\-!#$%&'(){}@^`~]{1,3})?$/;

/** The 8.3 alias DIR shows for a name (no collision numbering beyond ~1). */
export function shortName(name: string): string {
  if (name === "." || name === "..") return name;
  const upper = name.toUpperCase();
  if (VALID_83.test(upper)) return upper;
  const dot = upper.lastIndexOf(".");
  const clean = (s: string) => s.replace(/[^A-Z0-9_\-!#$%&'(){}@^`~]/g, "");
  const base = clean(dot > 0 ? upper.slice(0, dot) : upper);
  const ext = dot > 0 ? clean(upper.slice(dot + 1)).slice(0, 3) : "";
  return base.slice(0, 6) + "~1" + (ext ? "." + ext : "");
}

export const splitName = (short: string): [string, string] => {
  if (short === "." || short === "..") return [short, ""];
  const dot = short.lastIndexOf(".");
  return dot > 0 ? [short.slice(0, dot), short.slice(dot + 1)] : [short, ""];
};

/** "/mnt/c/GAMES" → "C:\GAMES" */
export function toDos(unix: string): string {
  if (unix === DRIVE_ROOT) return "C:\\";
  if (unix.startsWith(DRIVE_ROOT + "/")) return "C:" + unix.slice(DRIVE_ROOT.length).replace(/\//g, "\\");
  return "\\\\WSL$" + unix.replace(/\//g, "\\");
}

const sameName = (entry: string, wanted: string) => {
  const w = wanted.toUpperCase();
  return entry.toUpperCase() === w || shortName(entry) === w;
};

/** The real name of `seg` inside `dir`, matched like DOS does (case-insensitive, short names). */
export async function findEntry(fs: IFileSystem, dir: string, seg: string): Promise<string | null> {
  let names: string[];
  try {
    names = await fs.readdir(dir);
  } catch {
    return null;
  }
  return names.find((n) => n === seg) ?? names.find((n) => sameName(n, seg)) ?? null;
}

export const unquote = (s: string) => s.replace(/"/g, "");

/**
 * Turns a DOS path into a Unix path. Existing segments resolve to their real
 * names; missing ones are upper-cased (that's how DOS would create them).
 */
export async function resolveDos(fs: IFileSystem, cwd: string, input: string): Promise<string> {
  let p = unquote(input.trim());
  const drive = /^([a-zA-Z]):/.exec(p);
  if (drive) {
    if (drive[1].toUpperCase() !== "C") throw new DosError("Invalid drive specification");
    p = p.slice(2);
  }
  const parts = p.startsWith("\\") ? [] : cwd.slice(DRIVE_ROOT.length).split("/").filter(Boolean);
  for (const seg of p.split(/[\\/]/)) {
    if (!seg || seg === ".") continue;
    if (/^\.{2,}$/.test(seg)) {
      // ".." goes up one; Windows 9x also took "..." for two levels up
      for (let i = 1; i < seg.length; i++) parts.pop();
      continue;
    }
    const dir = DRIVE_ROOT + (parts.length ? "/" + parts.join("/") : "");
    parts.push((await findEntry(fs, dir, seg)) ?? seg.toUpperCase());
  }
  return DRIVE_ROOT + (parts.length ? "/" + parts.join("/") : "");
}

export const parentOf = (unix: string) => unix.slice(0, unix.lastIndexOf("/")) || "/";
export const baseOf = (unix: string) => unix.slice(unix.lastIndexOf("/") + 1);

export const hasWildcard = (s: string) => /[*?]/.test(s);

/** DOS wildcard match on the long or the short name. */
export function matchWild(pattern: string, name: string): boolean {
  const p = pattern.toUpperCase();
  if (p === "*.*" || p === "*") return true;
  const re = new RegExp(
    "^" +
      p
        .replace(/[.+^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, ".*")
        .replace(/\?/g, ".?") +
      "$",
  );
  return re.test(name.toUpperCase()) || re.test(shortName(name));
}
