// Messages between the C IDE page and its worker (./worker.ts)

export type ToWorker =
  | { type: "init"; cc: WebAssembly.Module; files: [string, Uint8Array][] }
  | { type: "run"; source: string; args: string[] }
  /** a line typed into the console, or null for end of input (Ctrl+D) */
  | { type: "stdin"; text: string | null };

export type FromWorker =
  | { type: "compiled"; ok: boolean; log: string; ms: number; size?: number }
  | { type: "output"; chunks: { fd: 1 | 2; bytes: Uint8Array }[] }
  /** the program is waiting for a line of input */
  | { type: "input" }
  /** code null: crashed or stopped, see error */
  | { type: "exit"; code: number | null; ms: number; error?: string };
