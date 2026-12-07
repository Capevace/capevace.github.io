// Everything that needs just-bash. Loaded with a dynamic import so the
// terminal can draw its banner while this (large) chunk is still arriving.
import { Bash, getCommandNames, InMemoryFs, type IFileSystem, type InitialFiles } from "just-bash/browser";
import { DRIVE_ROOT, EMPTY_DIRS, FILES, HIDDEN, HOME, INSTALL_DATE } from "./files/content";
import { extraCommands } from "./wsl/commands";
import { WslShell } from "./wsl/shell";

export interface Backend {
  fs: IFileSystem;
  /** Unix paths with the DOS hidden attribute */
  hidden: Set<string>;
  wsl: WslShell;
}

export async function createBackend(): Promise<Backend> {
  const files: InitialFiles = {};
  for (const [path, seed] of Object.entries(FILES)) {
    files[path] = { content: typeof seed === "function" ? seed() : seed, mtime: INSTALL_DATE };
  }
  const fs = new InMemoryFs(files);
  for (const dir of EMPTY_DIRS) await fs.mkdir(dir, { recursive: true });

  const env = {
    HOME,
    USER: "lukas",
    LOGNAME: "lukas",
    HOSTNAME: "mateffyos",
    SHELL: "/bin/bash",
    TERM: "xterm-256color",
    LANG: "en_US.UTF-8",
    TZ: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  };
  let shell: WslShell | null = null;
  const extra = extraCommands(() => shell?.history ?? []);
  const bash = new Bash({ fs, cwd: HOME, env, customCommands: extra, defenseInDepth: false });
  shell = new WslShell(bash, fs, env, [...getCommandNames(), ...extra.map((c) => c.name)]);
  await shell.loadHistory();

  // just-bash creates a default /home/user; this machine only has one user.
  await fs.rm("/home/user", { recursive: true, force: true }).catch(() => {});
  // Folders get the install date too, so DIR looks like 1998.
  for (const path of fs.getAllPaths()) {
    if (!path.startsWith(DRIVE_ROOT)) continue;
    const st = await fs.stat(path).catch(() => null);
    if (st?.isDirectory) await fs.utimes(path, INSTALL_DATE, INSTALL_DATE);
  }
  return { fs, hidden: new Set(HIDDEN), wsl: shell };
}
