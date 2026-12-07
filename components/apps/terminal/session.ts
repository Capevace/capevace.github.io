// Ties the terminal to the shells: DOS by default, WSL after `wsl`.
import type { Backend } from "./backend";
import { DosShell } from "./dos/shell";
import { BANNER } from "./dos/system";
import { HOME } from "./files/content";
import type { Hooks } from "./dos/types";
import { toCrlf, type TermIO } from "./io";
import { LineEditor, type Completer } from "./lineEditor";

export interface TermSink {
  write(data: string): void;
  cols(): number;
  rows(): number;
}

const remember = (history: string[], line: string) => {
  if (line.trim() && history[history.length - 1] !== line) history.push(line);
  if (history.length > 200) history.shift();
};

export class Session {
  private readonly editor: LineEditor;
  private abort = new AbortController();
  private disposed = false;
  private motdShown = false;
  readonly io: TermIO;

  constructor(
    private readonly term: TermSink,
    private readonly hooks: Hooks,
    private readonly load: () => Promise<Backend>,
    /** Start straight in the Linux shell (the "WSL" Start menu entry); leaving it closes the window */
    private readonly linux = false,
  ) {
    this.editor = new LineEditor((s) => this.out(s), () => Math.max(1, term.cols()));
    this.editor.onInterrupt = () => {
      this.out("^C\r\n");
      this.abort.abort();
    };
    this.io = {
      write: (s) => this.out(toCrlf(s)),
      cols: () => term.cols(),
      rows: () => term.rows(),
      readKey: () => this.editor.readKey(),
      readLine: (prompt, hidden) => this.editor.readLine(prompt, { hidden }),
      signal: () => this.abort.signal,
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    };
  }

  feed(data: string) {
    if (!this.disposed) this.editor.feed(data);
  }

  dispose() {
    this.disposed = true;
    this.abort.abort();
  }

  private out(s: string) {
    if (!this.disposed) this.term.write(s);
  }

  private async readCommand(prompt: string, history: string[], complete: Completer) {
    const lines = prompt.split("\n");
    const last = lines.pop() ?? "";
    if (lines.length) this.io.write(lines.join("\n") + "\n");
    const line = await this.editor.readLine(last, { history, complete });
    if (line !== null) remember(history, line);
    this.abort = new AbortController();
    return line;
  }

  async run() {
    if (!this.linux) this.io.write(BANNER + "\n");
    let backend: Backend;
    try {
      backend = await this.load();
    } catch {
      this.io.write("General failure reading drive C\nAbort, Retry, Fail?\n");
      return;
    }
    if (this.linux) {
      await this.runWsl(backend, HOME);
      if (!this.disposed) this.hooks.close();
      return;
    }
    const dos = new DosShell(backend.fs, backend.hidden, this.hooks);
    while (!this.disposed) {
      const line = await this.readCommand(dos.prompt(), dos.history, dos.complete);
      if (line === null || this.disposed) continue;
      const res = await dos.execute(line, this.io);
      if (res === "exit") return this.hooks.close();
      if (res === "wsl") await this.runWsl(backend, dos.state.cwd);
      // COMMAND.COM leaves a blank line between a command's output and the next prompt
      if (line.trim() && !/^\s*cls\s*$/i.test(line) && dos.state.echo) this.io.write("\n");
    }
  }

  private async runWsl(backend: Backend, cwd: string) {
    const { wsl, fs } = backend;
    wsl.enter(cwd);
    if (!this.motdShown) {
      this.motdShown = true;
      const motd = await fs.readFile("/etc/motd").catch(() => "");
      // Started from the WSL entry there is no DOS to go back to
      this.io.write(this.linux ? motd.replace("to go back to DOS", "to close the window") : motd);
      this.io.write("\n");
    }
    while (!this.disposed) {
      const line = await this.readCommand(wsl.prompt(), wsl.history, wsl.complete);
      if (line === null || this.disposed) continue;
      try {
        if ((await wsl.run(line, this.io)) === "exit") {
          this.io.write("logout\n");
          return;
        }
      } catch (e) {
        this.io.write(`bash: ${e instanceof Error ? e.message : String(e)}\n`);
      }
    }
  }
}
