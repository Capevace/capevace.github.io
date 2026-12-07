// The Linux side: a just-bash session whose cwd and environment persist
// between commands, plus a few interactive jokes just-bash can't do itself.
import type { Bash, IFileSystem } from "just-bash/browser";
import { CLEAR, fg, RESET, type TermIO } from "../io";
import type { Completion } from "../lineEditor";
import { HOME } from "../files/content";
import { matrix } from "../effects/matrix";
import { clippoArt } from "../effects/clippo";

const SKIP_ENV = new Set(["?", "PWD", "OLDPWD"]);

export class WslShell {
  private cwd = HOME;
  private oldPwd = HOME;
  private env: Record<string, string> = {};
  /** Lines for Up/Down; starts with the diary in ~/.bash_history. */
  readonly history: string[] = [];
  private commandNames: string[] = [];

  constructor(
    private readonly bash: Bash,
    private readonly fs: IFileSystem,
    initialEnv: Record<string, string>,
    commandNames: string[],
  ) {
    this.env = { ...initialEnv };
    this.commandNames = [...new Set(commandNames)].sort();
  }

  async loadHistory() {
    try {
      const text = await this.fs.readFile(`${HOME}/.bash_history`);
      this.history.push(...text.split("\n").filter((l) => l.trim()));
    } catch {
      /* deleted by the visitor: fine */
    }
  }

  enter(cwd: string) {
    this.cwd = cwd;
  }

  prompt(): string {
    const path = this.cwd === HOME || this.cwd.startsWith(HOME + "/") ? "~" + this.cwd.slice(HOME.length) : this.cwd;
    return `${fg.brightGreen}lukas@mateffyos${RESET}:${fg.brightBlue}${path}${RESET}$ `;
  }

  /** Runs one line. Resolves "exit" when the user leaves WSL. */
  async run(line: string, io: TermIO): Promise<"exit" | void> {
    const trimmed = line.trim();
    if (!trimmed) return;
    if (/^(exit|logout|cmd(\.exe)?|command(\.com)?)(\s|$)/i.test(trimmed)) return "exit";
    if (/^wsl(\.exe)?$/i.test(trimmed)) {
      io.write("You're already in WSL. It's subsystems all the way down.\n");
      return;
    }
    if (/^c?matrix$/.test(trimmed)) return matrix(io);
    if (trimmed === "clear" || trimmed === "reset") {
      io.write(CLEAR);
      return;
    }
    if (/^sudo(\s|$)/.test(trimmed)) return this.sudo(trimmed.slice(4).trim(), io);
    if (isRmRoot(trimmed)) return rmRoot(io);

    const res = await this.bash.exec(line, {
      cwd: this.cwd,
      env: { ...this.env, PWD: this.cwd, OLDPWD: this.oldPwd },
      replaceEnv: true,
      signal: io.signal(),
    });
    let out = res.stdout;
    if (res.stderr && !io.signal().aborted) out += `${fg.brightRed}${res.stderr}${RESET}`;
    if (out && !out.endsWith("\n")) out += "\n";
    io.write(out);
    if (res.env) {
      this.cwd = res.env.PWD || this.cwd;
      this.oldPwd = res.env.OLDPWD || this.oldPwd;
      const env: Record<string, string> = {};
      for (const [k, v] of Object.entries(res.env)) if (!SKIP_ENV.has(k)) env[k] = v;
      this.env = env;
    }
  }

  private async sudo(rest: string, io: TermIO) {
    if (/^make me a sandwich/i.test(rest)) {
      io.write("Okay.\n");
      return;
    }
    if (!rest) {
      io.write("usage: sudo <command>   (results not guaranteed)\n");
      return;
    }
    if ((await io.readLine("[sudo] password for lukas: ", true)) === null) return;
    await io.sleep(600);
    if (isRmRoot(rest)) return rmRoot(io);
    io.write(
      "lukas is not in the sudoers file. This incident will be reported.\n" +
        `${fg.dim}(Reported to Clippo. He is not angry, just disappointed.)${RESET}\n`,
    );
  }

  complete = async (line: string, cursor: number): Promise<Completion | null> => {
    const before = line.slice(0, cursor);
    const from = before.lastIndexOf(" ") + 1;
    const word = before.slice(from);
    if (from === 0 && !word.includes("/")) {
      const hits = this.commandNames.filter((c) => c.startsWith(word));
      return { from, candidates: hits.length === 1 ? [hits[0] + " "] : hits };
    }
    const slash = word.lastIndexOf("/");
    const dirPart = word.slice(0, slash + 1);
    const prefix = word.slice(slash + 1);
    const dirAbs = this.fs.resolvePath(this.cwd, (dirPart || ".").replace(/^~(?=\/|$)/, HOME));
    let names: string[];
    try {
      names = await this.fs.readdir(dirAbs);
    } catch {
      return null;
    }
    const hits = names.filter((n) => n.startsWith(prefix) && (prefix.startsWith(".") || !n.startsWith(".")));
    const candidates = await Promise.all(
      hits.map(async (n) => {
        const st = await this.fs.stat(`${dirAbs}/${n}`).catch(() => null);
        const name = n.includes(" ") ? n.replace(/ /g, "\\ ") : n;
        return dirPart + name + (hits.length === 1 ? (st?.isDirectory ? "/" : " ") : "");
      }),
    );
    return { from, candidates };
  };
}

function isRmRoot(cmd: string): boolean {
  const t = cmd.split(/\s+/);
  if (t[0] !== "rm") return false;
  const flags = t.filter((a) => a.startsWith("-")).join("");
  const targets = t.slice(1).filter((a) => !a.startsWith("-"));
  return /r/i.test(flags) && targets.some((a) => a === "/" || a === "/*");
}

async function rmRoot(io: TermIO) {
  for (const dir of ["/bin", "/etc", "/usr", "/mnt/c/WINDOWS", "/home/lukas"]) {
    io.write(`removing ${dir} `);
    for (let i = 0; i < 3; i++) {
      await io.sleep(180);
      io.write(".");
    }
    io.write(dir === "/home/lukas" ? ` ${fg.yellow}wait.${RESET}\n` : " done\n");
  }
  await io.sleep(500);
  io.write(`rm: cannot remove '/': Clippo is standing in the way\n\n`);
  io.write(clippoArt(["It looks like you're trying", "to delete everything.", "", "I took the liberty of", "not letting you."]));
}
