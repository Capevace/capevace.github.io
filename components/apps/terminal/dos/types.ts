import type { IFileSystem } from "just-bash/browser";
import type { TermIO } from "../io";

/** Things the terminal can do outside itself. */
export interface Hooks {
  close(): void;
  /** Opens another MateffyOS program window by registry id. */
  launchApp(id: string): void;
  summonClippo(): void;
}

export interface DosState {
  cwd: string;
  env: Map<string, string>;
  /** After "Fail" on a missing floppy, like the real thing. */
  invalidDrive: boolean;
  echo: boolean;
}

export interface DosContext {
  io: TermIO;
  fs: IFileSystem;
  hidden: Set<string>;
  state: DosState;
  hooks: Hooks;
  /** Runs another command line (batch files, CLIPPO's help). */
  exec(line: string): Promise<CommandResult>;
}

export type CommandResult = void | "exit" | "wsl";
export type Command = (ctx: DosContext, args: string) => Promise<CommandResult> | CommandResult;
