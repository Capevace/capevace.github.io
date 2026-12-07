/** What the shells see of the terminal: an output sink plus a few interactive helpers. */
export interface TermIO {
  /** Writes text; bare `\n` is turned into `\r\n`. */
  write(text: string): void;
  cols(): number;
  rows(): number;
  /** Waits for one key press (returns the raw key data). */
  readKey(): Promise<string>;
  /** Reads a line after showing `prompt` (null on Ctrl+C). `hidden` echoes nothing (passwords). */
  readLine(prompt: string, hidden?: boolean): Promise<string | null>;
  /** Aborted when the user presses Ctrl+C while a command runs. */
  signal(): AbortSignal;
  sleep(ms: number): Promise<void>;
}

export const ESC = "\x1b";
export const CSI = "\x1b[";
export const RESET = "\x1b[0m";
export const CLEAR = "\x1b[2J\x1b[3J\x1b[H";

export const fg = {
  black: "\x1b[30m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  grey: "\x1b[37m",
  bright: "\x1b[1m",
  brightRed: "\x1b[91m",
  brightGreen: "\x1b[92m",
  brightBlue: "\x1b[94m",
  brightMagenta: "\x1b[95m",
  brightCyan: "\x1b[96m",
  white: "\x1b[97m",
  dim: "\x1b[90m",
};

export const toCrlf = (s: string) => s.replace(/\r?\n/g, "\r\n");

const ANSI_RE = /\x1b\[[0-9;?]*[A-Za-z]/g;
/** Visible width of a string (ANSI sequences removed; every code point is one cell). */
export const visibleLength = (s: string) => Array.from(s.replace(ANSI_RE, "")).length;

export const padRight = (s: string, n: number) => s + " ".repeat(Math.max(0, n - s.length));
export const padLeft = (s: string, n: number) => " ".repeat(Math.max(0, n - s.length)) + s;
export const thousands = (n: number) => n.toLocaleString("en-US");
