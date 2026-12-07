import { CSI, visibleLength } from "./io";

export interface Completion {
  /** Index in the line where the completed word starts. */
  from: number;
  candidates: string[];
}
export type Completer = (line: string, cursor: number) => Promise<Completion | null>;

export interface ReadLineOptions {
  history?: string[];
  hidden?: boolean;
  complete?: Completer;
}

type Reader =
  | { kind: "line"; resolve: (line: string | null) => void; opts: ReadLineOptions }
  | { kind: "key"; resolve: (key: string) => void };

const KEY_RE = /^\x1b(?:\[[0-9;]*[A-Za-z~]|O[A-Za-z]|.)?/;

/** Splits raw terminal input into keys: single characters or whole escape sequences. */
function tokenize(data: string): string[] {
  const keys: string[] = [];
  let i = 0;
  while (i < data.length) {
    if (data[i] === "\x1b") {
      const m = KEY_RE.exec(data.slice(i));
      const len = m ? m[0].length : 1;
      keys.push(data.slice(i, i + len));
      i += len;
    } else {
      const cp = data.codePointAt(i) ?? 0;
      const ch = String.fromCodePoint(cp);
      keys.push(ch);
      i += ch.length;
    }
  }
  return keys;
}

const commonPrefix = (words: string[]) =>
  words.reduce((acc, w) => {
    let n = 0;
    while (n < acc.length && n < w.length && acc[n].toLowerCase() === w[n].toLowerCase()) n++;
    return acc.slice(0, n);
  });

/**
 * A small readline: prompt, cursor movement, history, Ctrl+C, tab completion.
 * Keeps track of the cursor itself so long lines that wrap redraw correctly.
 */
export class LineEditor {
  private reader: Reader | null = null;
  private pending: string[] = [];
  private buf: string[] = [];
  private idx = 0;
  /** Cursor position in cells, counted from the first cell of the prompt. */
  private abs = 0;
  private prompt = "";
  private promptWidth = 0;
  private histPos = 0;
  private draft = "";
  private lastWasTab = false;
  private completing = false;

  /** Called on Ctrl+C while no line is being read (a command is running). */
  onInterrupt: () => void = () => {};

  constructor(
    private readonly write: (s: string) => void,
    private readonly cols: () => number,
  ) {}

  readLine(prompt: string, opts: ReadLineOptions = {}): Promise<string | null> {
    return new Promise((resolve) => {
      this.buf = [];
      this.idx = 0;
      this.histPos = opts.history?.length ?? 0;
      this.draft = "";
      this.lastWasTab = false;
      this.prompt = prompt;
      this.write(prompt);
      this.promptWidth = visibleLength(prompt);
      this.abs = this.promptWidth;
      this.normalizeWrap();
      this.reader = { kind: "line", resolve, opts };
      this.drain();
    });
  }

  readKey(): Promise<string> {
    return new Promise((resolve) => {
      this.reader = { kind: "key", resolve };
      this.drain();
    });
  }

  /** Drops type-ahead (used after Ctrl+C). */
  clearPending() {
    this.pending = [];
  }

  feed(data: string) {
    for (const key of tokenize(data)) {
      if (!this.reader && key === "\x03") {
        this.pending = [];
        this.onInterrupt();
        continue;
      }
      this.pending.push(key);
    }
    this.drain();
  }

  private drain() {
    while (this.reader && this.pending.length && !this.completing) {
      this.handle(this.pending.shift() as string);
    }
  }

  private handle(key: string) {
    const r = this.reader;
    if (!r) return;
    if (r.kind === "key") {
      this.reader = null;
      r.resolve(key);
      return;
    }
    const wasTab = this.lastWasTab;
    this.lastWasTab = false;
    const hidden = !!r.opts.hidden;
    switch (key) {
      case "\r":
      case "\n": {
        const line = this.buf.join("");
        if (!hidden) this.moveTo(this.promptWidth + this.buf.length);
        this.write("\r\n");
        this.reader = null;
        r.resolve(line);
        return;
      }
      case "\x03":
        if (!hidden) this.moveTo(this.promptWidth + this.buf.length);
        this.write("^C\r\n");
        this.reader = null;
        r.resolve(null);
        return;
      case "\x7f":
      case "\b":
        if (this.idx > 0) {
          this.buf.splice(this.idx - 1, 1);
          this.idx--;
          if (!hidden) this.redraw();
        }
        return;
      case "\x1b[3~":
        if (this.idx < this.buf.length) {
          this.buf.splice(this.idx, 1);
          if (!hidden) this.redraw();
        }
        return;
      case "\x1b[D":
      case "\x1bOD":
      case "\x02":
        if (this.idx > 0 && !hidden) this.moveTo(this.promptWidth + --this.idx);
        return;
      case "\x1b[C":
      case "\x1bOC":
      case "\x06":
        if (this.idx < this.buf.length && !hidden) this.moveTo(this.promptWidth + ++this.idx);
        return;
      case "\x1b[H":
      case "\x1bOH":
      case "\x1b[1~":
      case "\x01":
        if (!hidden) this.moveTo(this.promptWidth + (this.idx = 0));
        return;
      case "\x1b[F":
      case "\x1bOF":
      case "\x1b[4~":
      case "\x05":
        if (!hidden) this.moveTo(this.promptWidth + (this.idx = this.buf.length));
        return;
      case "\x15": // Ctrl+U
        this.buf.splice(0, this.idx);
        this.idx = 0;
        if (!hidden) this.redraw();
        return;
      case "\x0b": // Ctrl+K
        this.buf.splice(this.idx);
        if (!hidden) this.redraw();
        return;
      case "\x17": {
        // Ctrl+W: delete the word before the cursor
        let i = this.idx;
        while (i > 0 && this.buf[i - 1] === " ") i--;
        while (i > 0 && this.buf[i - 1] !== " ") i--;
        this.buf.splice(i, this.idx - i);
        this.idx = i;
        if (!hidden) this.redraw();
        return;
      }
      case "\x1b[A":
      case "\x1bOA":
        this.historyStep(-1, r.opts.history);
        return;
      case "\x1b[B":
      case "\x1bOB":
        this.historyStep(1, r.opts.history);
        return;
      case "\x1b":
        // Escape clears the line, like COMMAND.COM.
        this.setLine("");
        return;
      case "\x1a": // Ctrl+Z
      case "\x1b[17~": // F6, the DOS way to type ^Z
        this.insert("^Z", hidden);
        return;
      case "\t":
        if (r.opts.complete && !hidden) void this.complete(r.opts.complete, wasTab);
        return;
    }
    if (key.startsWith("\x1b") || key < " ") return; // unhandled control key
    this.insert(key, hidden);
  }

  private insert(text: string, hidden: boolean) {
    const chars = Array.from(text);
    this.buf.splice(this.idx, 0, ...chars);
    this.idx += chars.length;
    if (hidden) return;
    if (this.idx === this.buf.length) {
      this.write(text);
      this.abs += chars.length;
      this.normalizeWrap();
    } else {
      this.redraw();
    }
  }

  private historyStep(dir: number, history?: string[]) {
    if (!history?.length) return;
    if (this.histPos === history.length) this.draft = this.buf.join("");
    const next = Math.min(history.length, Math.max(0, this.histPos + dir));
    if (next === this.histPos) return;
    this.histPos = next;
    this.setLine(next === history.length ? this.draft : history[next]);
  }

  private setLine(text: string) {
    this.buf = Array.from(text);
    this.idx = this.buf.length;
    this.redraw();
  }

  private async complete(complete: Completer, list: boolean) {
    this.completing = true;
    try {
      const line = this.buf.join("");
      const res = await complete(line, this.idx);
      if (!res || !res.candidates.length || this.reader?.kind !== "line") return;
      const word = line.slice(res.from, this.idx);
      const prefix = commonPrefix(res.candidates);
      if (res.candidates.length === 1 || prefix.length > word.length) {
        const insert = res.candidates.length === 1 ? res.candidates[0] : prefix;
        const tail = this.buf.slice(this.idx);
        const head = Array.from(line.slice(0, res.from) + insert);
        this.buf = [...head, ...tail];
        this.idx = head.length;
        this.redraw();
      } else if (list) {
        this.moveTo(this.promptWidth + this.buf.length);
        this.write("\r\n" + res.candidates.join("  ") + "\r\n");
        // Re-show the prompt line below the listing.
        this.write(this.prompt);
        this.abs = this.promptWidth;
        this.normalizeWrap();
        this.redraw();
      } else {
        this.lastWasTab = true;
      }
    } finally {
      this.completing = false;
      this.drain();
    }
  }

  private row(abs: number) {
    return Math.floor(abs / this.cols());
  }

  private moveTo(target: number) {
    const cols = this.cols();
    const dr = this.row(target) - this.row(this.abs);
    let seq = "";
    if (dr < 0) seq += `${CSI}${-dr}A`;
    if (dr > 0) seq += `${CSI}${dr}B`;
    seq += `${CSI}${(target % cols) + 1}G`;
    this.write(seq);
    this.abs = target;
  }

  /** After writing up to the right edge the cursor sits in a pending wrap; make it real. */
  private normalizeWrap() {
    if (this.abs > 0 && this.abs % this.cols() === 0) this.write("\r\n");
  }

  private redraw() {
    this.moveTo(this.promptWidth);
    this.write(this.buf.join(""));
    this.abs = this.promptWidth + this.buf.length;
    this.normalizeWrap();
    this.write(`${CSI}J`);
    this.moveTo(this.promptWidth + this.idx);
  }
}
