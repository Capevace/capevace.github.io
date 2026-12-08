// Main-thread side of the PHP runtime: downloads PHP (wasm) and the Laravel
// bundle from this site once per page view (only when the IDE opens), and
// talks to the PHP worker (./worker.ts).
import { BUNDLE } from "./bundle";
import type { Call, ConsoleResult, FileMap, FromWorker, HttpRequest, HttpResponse, Overrides, ToWorker } from "./protocol";

const BASE = `${import.meta.env.BASE_URL}apps/laravel-ide/`;
const url = (file: string) => `${BASE}${file}?v=${BUNDLE.hash}`;

export type Assets = { wasm: WebAssembly.Module; pack: Uint8Array };
export type Progress = (loaded: number, total: number) => void;

let assets: Promise<Assets> | null = null;
const listeners = new Set<Progress>();
const got = { wasm: 0, pack: 0 };

/** PHP's WebAssembly module and the Laravel bundle, fetched once and shared */
export function loadAssets(onProgress?: Progress): Promise<Assets> {
  if (onProgress) listeners.add(onProgress);
  if (!assets) {
    got.wasm = got.pack = 0;
    const tick = () => {
      for (const l of listeners) l(got.wasm + got.pack, BUNDLE.wasmGz + BUNDLE.packGz);
    };
    assets = Promise.all([
      download(url("php.wasm.gz"), (n) => ((got.wasm = n), tick())).then((bytes) =>
        WebAssembly.compile(bytes as Uint8Array<ArrayBuffer>),
      ),
      download(url("laravel.pack.gz"), (n) => ((got.pack = n), tick())),
    ])
      .then(([wasm, pack]) => ({ wasm, pack }))
      .catch((e) => {
        assets = null; // let the next attempt retry
        throw e;
      });
  }
  const p = assets;
  return onProgress ? p.finally(() => listeners.delete(onProgress)) : p;
}

async function download(src: string, progress: (n: number) => void): Promise<Uint8Array> {
  const res = await fetch(src);
  if (!res.ok || !res.body) throw new Error(`${src.split("?")[0]}: HTTP ${res.status}`);
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    n += value.length;
    progress(n);
  }
  let data = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    data.set(p, o);
    o += p.length;
  }
  // a server may already have undone the gzip (Content-Encoding): check the magic
  if (data[0] === 0x1f && data[1] === 0x8b) {
    const stream = new Blob([data as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream("gzip"));
    data = new Uint8Array(await new Response(stream).arrayBuffer());
  }
  return data;
}

export type Ready = { files: FileMap; defaults: FileMap; vendor: string[]; ms: number };

/** One PHP worker. Calls run one after another. */
export class Php {
  private worker: Worker;
  private seq = 0;
  private pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
  readonly ready: Promise<Ready>;
  onChanged: (files: FileMap, deleted: string[]) => void = () => {};
  onDb: (bytes: Uint8Array) => void = () => {};
  onCrash: (message: string) => void = () => {};
  dead = false;

  constructor(a: Assets, overrides: Overrides, db: Uint8Array | null) {
    this.worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module", name: "laravel-ide" });
    let ok: (r: Ready) => void;
    let fail: (e: Error) => void;
    this.ready = new Promise<Ready>((res, rej) => ((ok = res), (fail = rej)));
    this.worker.onmessage = (e: MessageEvent<FromWorker>) => {
      const m = e.data;
      switch (m.type) {
        case "ready":
          ok(m);
          return;
        case "fatal":
          fail(new Error(m.message));
          return;
        case "changed":
          this.onChanged(m.files, m.deleted);
          return;
        case "db":
          this.onDb(m.bytes);
          return;
        case "result": {
          const p = this.pending.get(m.id);
          if (!p) return;
          this.pending.delete(m.id);
          if ("error" in m) p.reject(new Error(m.error));
          else p.resolve(m.value);
          return;
        }
      }
    };
    this.worker.onerror = (e) => {
      const msg = e.message || "the PHP worker crashed";
      fail(new Error(msg));
      this.crash(msg);
    };
    const init: ToWorker = { type: "init", wasm: a.wasm, glueUrl: new URL(url("php.js"), location.href).href, pack: a.pack, overrides, db };
    this.worker.postMessage(init);
  }

  private crash(message: string) {
    if (this.dead) return;
    this.dead = true;
    for (const p of this.pending.values()) p.reject(new Error(message));
    this.pending.clear();
    this.worker.terminate();
    this.onCrash(message);
  }

  private call<T>(c: Call): Promise<T> {
    if (this.dead) return Promise.reject(new Error("PHP isn't running"));
    const id = ++this.seq;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
      this.worker.postMessage({ id, ...c } as ToWorker);
    }).catch((e: Error) => {
      // a wasm trap ("unreachable", out of memory) leaves PHP unusable
      if (/RuntimeError|unreachable|out of memory|memory access out of bounds/i.test(e.message)) this.crash(e.message);
      throw e;
    });
  }

  request(req: HttpRequest) {
    return this.call<HttpResponse>({ type: "request", req });
  }
  artisan(args: string[]) {
    return this.call<ConsoleResult>({ type: "artisan", args });
  }
  evaluate(code: string) {
    return this.call<ConsoleResult>({ type: "eval", code });
  }
  write(path: string, content: string) {
    return this.call<null>({ type: "write", path, content });
  }
  remove(path: string) {
    return this.call<null>({ type: "delete", path });
  }
  reset() {
    return this.call<FileMap>({ type: "reset" });
  }
  terminate() {
    this.dead = true;
    this.worker.terminate();
    for (const p of this.pending.values()) p.reject(new Error("stopped"));
    this.pending.clear();
  }
}
