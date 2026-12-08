// Messages between the IDE (main thread) and the PHP worker (./worker.ts).

/** project files: path relative to the app root → text, or null for a binary file */
export type FileMap = Record<string, string | null>;
/** saved edits on top of the bundled app: text, or null = deleted */
export type Overrides = Record<string, string | null>;

export type HttpRequest = {
  method: string;
  /** path + query, e.g. "/packages?tech=PHP" */
  url: string;
  headers?: Record<string, string>;
  body?: Uint8Array;
};
export type HttpResponse = {
  status: number;
  headers: Record<string, string[]>;
  body: Uint8Array;
  /** PHP's stderr (warnings, fatal errors) */
  errors: string;
  ms: number;
};
export type ConsoleResult = { output: string; status: number; ms: number };

export type Call =
  | { type: "request"; req: HttpRequest }
  | { type: "artisan"; args: string[] }
  | { type: "eval"; code: string }
  | { type: "write"; path: string; content: string }
  | { type: "delete"; path: string }
  | { type: "reset" };

export type ToWorker =
  | {
      type: "init";
      wasm: WebAssembly.Module;
      glueUrl: string;
      pack: Uint8Array;
      overrides: Overrides;
      db: Uint8Array | null;
    }
  | ({ id: number } & Call);

export type FromWorker =
  | { type: "ready"; files: FileMap; defaults: FileMap; vendor: string[]; ms: number }
  | { type: "fatal"; message: string }
  | { type: "result"; id: number; ok: true; value: unknown }
  | { type: "result"; id: number; ok: false; error: string }
  /** project files that changed on the PHP side (artisan make:*, logs, …) */
  | { type: "changed"; files: FileMap; deleted: string[] }
  /** the SQLite database after a write, for persistence */
  | { type: "db"; bytes: Uint8Array };
