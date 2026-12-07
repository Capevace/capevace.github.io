// COMMAND.COM: parses a line, expands %VARS%, handles > redirection, finds
// built-ins, programs and batch files.
import type { IFileSystem } from "just-bash/browser";
import { RESET, type TermIO } from "../io";
import type { Completion } from "../lineEditor";
import { DRIVE_ROOT } from "../files/content";
import { matrix } from "../effects/matrix";
import { helpAsked } from "./args";
import * as files from "./files";
import { attrib, dir, dosDate, tree, vol } from "./listing";
import { baseOf, DosError, findEntry, parentOf, resolveDos, toDos } from "./paths";
import * as sys from "./system";
import type { Command, CommandResult, DosContext, DosState, Hooks } from "./types";

const echo: Command = (ctx, raw) => {
  const text = raw.replace(/^[\s.]/, "");
  const word = text.trim().toUpperCase();
  if (!raw.trim() && !raw.startsWith(".")) ctx.io.write(`ECHO is ${ctx.state.echo ? "on" : "off"}\n`);
  else if (word === "OFF" || word === "ON") ctx.state.echo = word === "ON";
  else ctx.io.write(text + "\n");
};

const set: Command = (ctx, raw) => {
  const arg = raw.trim();
  if (!arg) {
    ctx.io.write([...ctx.state.env].map(([k, v]) => `${k}=${v}\n`).join(""));
    return;
  }
  const eq = arg.indexOf("=");
  if (eq < 0) throw new DosError("Syntax error");
  const key = arg.slice(0, eq).trim().toUpperCase();
  const value = arg.slice(eq + 1);
  if (value) ctx.state.env.set(key, value);
  else ctx.state.env.delete(key);
};

const BUILTINS: Record<string, Command> = {
  ATTRIB: attrib,
  CD: files.cd,
  CHDIR: files.cd,
  CLS: sys.cls,
  COPY: files.copy,
  DATE: sys.date,
  DEL: files.del,
  ERASE: files.del,
  DELTREE: files.deltree,
  DIR: dir,
  ECHO: echo,
  EDIT: sys.edit,
  EXIT: () => "exit",
  FORMAT: sys.format,
  HELP: sys.help,
  MD: files.md,
  MKDIR: files.md,
  MEM: sys.mem,
  MOVE: files.move,
  PATH: (ctx, raw) => {
    if (raw.trim()) set(ctx, "PATH=" + raw.trim().replace(/^=/, ""));
    else ctx.io.write(`PATH=${ctx.state.env.get("PATH") ?? ""}\n`);
  },
  PAUSE: async (ctx) => {
    ctx.io.write("Press any key to continue . . .");
    await ctx.io.readKey();
    ctx.io.write("\n");
  },
  PROMPT: (ctx, raw) => set(ctx, "PROMPT=" + (raw.trim() || "$P$G")),
  RD: files.rd,
  RMDIR: files.rd,
  REM: () => {},
  REN: files.ren,
  RENAME: files.ren,
  SET: set,
  TIME: sys.time,
  TREE: tree,
  TYPE: files.type,
  VER: sys.ver,
  VOL: vol,
  WSL: () => "wsl",
  BASH: () => "wsl",
  // Not in the HELP list on purpose.
  MATRIX: (ctx) => matrix(ctx.io),
  XYZZY: (ctx) => ctx.io.write("Nothing happens.\n"),
  PLUGH: (ctx) => ctx.io.write("Nothing happens.\n"),
  CLIPPY: (ctx) =>
    ctx.io.write("Bad command or file name.\n(Did you mean CLIPPO? He's very sensitive about that.)\n"),
  WIN: (ctx) => ctx.io.write("You're already running MateffyOS. Look up.\n"),
  SUDO: (ctx) => ctx.io.write("This is DOS. Everyone is root here. Type WSL for that kind of thing.\n"),
  LS: (ctx) => ctx.io.write("Bad command or file name.\n(Psst: this is DOS. Try DIR. Or WSL.)\n"),
};

const EXECUTABLE = [".COM", ".EXE", ".BAT"];

export class DosShell {
  readonly state: DosState = {
    cwd: DRIVE_ROOT,
    env: new Map([
      ["COMSPEC", "C:\\COMMAND.COM"],
      ["PATH", "C:\\WINDOWS;C:\\WINDOWS\\COMMAND"],
      ["PROMPT", "$P$G"],
      ["TEMP", "C:\\WINDOWS\\TEMP"],
      ["WINDIR", "C:\\WINDOWS"],
    ]),
    invalidDrive: false,
    echo: true,
  };
  readonly history: string[] = [];

  constructor(
    private readonly fs: IFileSystem,
    private readonly hidden: Set<string>,
    private readonly hooks: Hooks,
  ) {}

  /** The prompt, rendered from $PROMPT; may contain newlines ($_). */
  prompt(): string {
    if (this.state.invalidDrive) return "Current drive is no longer valid>";
    if (!this.state.echo) return "";
    const tpl = this.state.env.get("PROMPT") ?? "$P$G";
    const now = new Date();
    const codes: Record<string, string> = {
      P: toDos(this.state.cwd),
      G: ">",
      L: "<",
      B: "|",
      Q: "=",
      $: "$",
      N: "C",
      D: dosDate(now),
      T: now.toLocaleTimeString("en-GB"),
      V: sys.VERSION,
      _: "\n",
      E: "\x1b",
    };
    return tpl.replace(/\$(.)/g, (m, c: string) => codes[c.toUpperCase()] ?? "") + RESET;
  }

  private context(io: TermIO): DosContext {
    return {
      io,
      fs: this.fs,
      hidden: this.hidden,
      state: this.state,
      hooks: this.hooks,
      exec: (line) => this.execute(line, io),
    };
  }

  async execute(input: string, io: TermIO): Promise<CommandResult> {
    let line = input.replace(/%([^%\s]+)%/g, (m, k: string) => this.state.env.get(k.toUpperCase()) ?? "");
    line = line.replace(/^@/, "").trim();
    if (!line) return;
    // "| MORE" is a no-op here; everything fits in the scrollback.
    line = line.replace(/\|\s*more\s*$/i, "").trim();

    const redirect = /^(.*?)\s*(>>?)\s*("[^"]+"|[^\s>]+)\s*$/.exec(line);
    if (redirect && !/^echo\.?$/i.test(redirect[1])) {
      return this.redirected(redirect[1], redirect[2] === ">>", redirect[3].replace(/"/g, ""), io);
    }
    try {
      return await this.dispatch(line, this.context(io));
    } catch (e) {
      if (e instanceof DosError) io.write(e.message + "\n");
      else io.write("General failure reading drive C\n");
    }
  }

  private async redirected(line: string, append: boolean, target: string, io: TermIO): Promise<CommandResult> {
    let captured = "";
    const capture: TermIO = { ...io, write: (s) => (captured += s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "")) };
    const result = await this.execute(line, capture);
    const dev = target.toUpperCase().replace(/:$/, "");
    if (dev === "NUL") return result;
    if (dev === "PRN" || dev === "LPT1") {
      io.write("Printer out of paper. (It's 1998. It's always out of paper.)\n");
      return result;
    }
    try {
      const path = await resolveDos(this.fs, this.state.cwd, target);
      if (append) await this.fs.appendFile(path, captured);
      else await this.fs.writeFile(path, captured);
    } catch (e) {
      io.write((e instanceof DosError ? e.message : "File creation error") + "\n");
    }
    return result;
  }

  private async dispatch(line: string, ctx: DosContext): Promise<CommandResult> {
    const drive = /^([a-zA-Z]):\s*$/.exec(line);
    if (drive) return sys.changeDrive(ctx, drive[1]);

    const token = line.split(/\s+/)[0];
    const afterToken = line.slice(token.length);
    // FORMAT.COM, MEM.EXE etc. are the built-ins they look like
    const withExt = /^(.+)\.(COM|EXE)$/i.exec(token);
    if (withExt && BUILTINS[withExt[1].toUpperCase()] && !/[\\:]/.test(withExt[1])) {
      return this.builtin(withExt[1].toUpperCase(), afterToken, ctx);
    }
    // CD.. / DIR/W / ECHO. glue the arguments to the name
    const m = /^([a-zA-Z0-9_~!#$&-]+)(.*)$/.exec(line);
    if (m && BUILTINS[m[1].toUpperCase()] && (!m[2] || /^[\s.\\/]/.test(m[2]))) {
      return this.builtin(m[1].toUpperCase(), m[2], ctx);
    }
    const program = await this.findProgram(token);
    if (program) {
      if (program.toUpperCase().endsWith(".BAT")) return this.batch(program, ctx);
      return sys.runProgram(ctx, program, baseOf(program));
    }
    throw new DosError("Bad command or file name");
  }

  private builtin(name: string, args: string, ctx: DosContext): Promise<CommandResult> | CommandResult {
    if (helpAsked(args) && name !== "ECHO") return sys.help(ctx, name);
    return BUILTINS[name](ctx, args);
  }

  /** Looks for NAME, NAME.COM, NAME.EXE, NAME.BAT in the current folder, then along PATH. */
  private async findProgram(token: string): Promise<string | null> {
    const hasExt = EXECUTABLE.some((e) => token.toUpperCase().endsWith(e));
    const names = hasExt ? [token] : EXECUTABLE.map((e) => token + e);
    const explicit = /[\\:]/.test(token);
    const dirs = [this.state.cwd];
    if (!explicit) {
      for (const p of (this.state.env.get("PATH") ?? "").split(";").filter(Boolean)) {
        dirs.push(await resolveDos(this.fs, DRIVE_ROOT, p).catch(() => ""));
      }
    }
    for (const d of dirs.filter(Boolean)) {
      for (const n of names) {
        const full = await resolveDos(this.fs, d, n).catch(() => "");
        if (!full) continue;
        const real = await findEntry(this.fs, parentOf(full), baseOf(full));
        if (!real) continue;
        const st = await this.fs.stat(`${parentOf(full)}/${real}`).catch(() => null);
        if (st?.isFile) return `${parentOf(full)}/${real}`;
      }
    }
    return null;
  }

  private async batch(path: string, ctx: DosContext): Promise<CommandResult> {
    const lines = (await this.fs.readFile(path)).split(/\r?\n/);
    const echoBefore = this.state.echo;
    try {
      for (const raw of lines) {
        if (ctx.io.signal().aborted) {
          ctx.io.write("Terminate batch job (Y/N)? Y\n");
          return;
        }
        const line = raw.trim();
        if (!line) continue;
        if (this.state.echo && !line.startsWith("@")) ctx.io.write(`\n${this.prompt()}${line}\n`);
        const res = await this.execute(line, ctx.io);
        if (res) return res;
      }
    } finally {
      this.state.echo = echoBefore;
    }
  }

  complete = async (line: string, cursor: number): Promise<Completion | null> => {
    const before = line.slice(0, cursor);
    const from = Math.max(before.lastIndexOf(" "), before.lastIndexOf('"')) + 1;
    const word = before.slice(from);
    const cut = word.lastIndexOf("\\");
    const dirPart = word.slice(0, cut + 1);
    const prefix = word.slice(cut + 1).toUpperCase();
    const dirPath = await resolveDos(this.fs, this.state.cwd, dirPart || ".").catch(() => null);
    if (!dirPath) return null;
    const names = await this.fs.readdir(dirPath).catch(() => [] as string[]);
    const hits = names.filter(
      (n) => n.toUpperCase().startsWith(prefix) && !this.hidden.has(`${dirPath}/${n}`) && !n.startsWith("."),
    );
    const candidates = await Promise.all(
      hits.map(async (n) => {
        if (hits.length > 1) return dirPart + n;
        const st = await this.fs.stat(`${dirPath}/${n}`).catch(() => null);
        const quoted = n.includes(" ") && !before.slice(0, from).endsWith('"') ? `"${n}"` : n;
        return dirPart + quoted + (st?.isDirectory ? "\\" : " ");
      }),
    );
    return { from, candidates };
  };
}
