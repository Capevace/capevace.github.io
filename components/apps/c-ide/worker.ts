// C IDE worker: compiles C with xcc's cc.wasm and runs the result, both over
// the WASI shim in ./wasi. Runs off the main thread so an endless loop only
// ever blocks this worker (the Stop button terminates it).
//
// Interactive stdin without SharedArrayBuffer (GitHub Pages can't send the
// cross-origin isolation headers it needs): when the program reads stdin and
// nothing has been typed yet, we abandon the run and report "waiting for
// input". Once a line arrives the program is replayed from the start with all
// input so far; clock and random values are recorded and replayed, so the
// program takes the same path, and the output it already showed is skipped.
import { Exit, MemFS, NeedInput, Wasi } from "./wasi";
import type { FromWorker, ToWorker } from "./protocol";

const ctx = self as unknown as {
  postMessage(msg: FromWorker, transfer?: Transferable[]): void;
  onmessage: ((e: MessageEvent<ToWorker>) => void) | null;
};
const post = (msg: FromWorker, transfer?: Transferable[]) => ctx.postMessage(msg, transfer);

/** Linked into every program: flush stdout before reading stdin, so a
    prompt without a newline shows up before the program waits (xcc's libc
    only flushes stdout at a newline). Replaces libc's read(). */
const RUNTIME_C = `#include <stdio.h>
#include <errno.h>
#include <wasi.h>
ssize_t read(int fd, void *buf, size_t size) {
  if (fd == 0) { fflush(stdout); fflush(stderr); }
  struct { void *p; size_t n; } iov = { buf, size };
  size_t got;
  if (fd_read(fd, &iov, 1, &got) == 0) return got;
  errno = EIO;
  return -1;
}
`;

const OUTPUT_LIMIT = 4 << 20;

let cc: WebAssembly.Module | null = null;
let sysroot: [string, Uint8Array][] = [];

// The current program and its replay state
let program: WebAssembly.Module | null = null;
let args: string[] = [];
let stdin = new Uint8Array(0);
let stdinEof = false;
let clockLog: bigint[] = [];
let randomLog: Uint8Array[] = [];
/** output bytes the page has already been sent (skipped on replay) */
let shown = 0;

// Output: each write goes out right away (a program may print a line and
// then spin forever, and the worker can't run timers meanwhile), but at most
// 64 messages per 30 ms; past that, writes are batched until the next window.
let pending: { fd: 1 | 2; parts: Uint8Array[] }[] = [];
let windowStart = 0;
let posts = 0;
function flush() {
  if (!pending.length) return;
  const chunks = pending.map(({ fd, parts }) => {
    const n = parts.reduce((a, p) => a + p.length, 0);
    const bytes = new Uint8Array(n);
    let o = 0;
    for (const p of parts) bytes.set(p, (o += p.length) - p.length);
    return { fd, bytes };
  });
  pending = [];
  post({ type: "output", chunks }, chunks.map((c) => c.bytes.buffer as ArrayBuffer));
}
function emit(fd: 1 | 2, bytes: Uint8Array) {
  const last = pending[pending.length - 1];
  if (last && last.fd === fd) last.parts.push(bytes);
  else pending.push({ fd, parts: [bytes] });
  maybeFlush();
}
function maybeFlush() {
  if (!pending.length) return;
  const now = performance.now();
  if (now - windowStart > 30) {
    windowStart = now;
    posts = 0;
  }
  if (posts < 64) {
    posts++;
    flush();
  }
}

class OutputLimit {}

function compile(source: string) {
  const fs = new MemFS(sysroot, ["/tmp", "/src"]);
  fs.write("/src/main.c", source);
  fs.write("/usr/lib/mateffyos_rt.c", RUNTIME_C);
  let log = "";
  const dec = new TextDecoder();
  const wasi = new Wasi({
    args: ["cc", "-o", "/tmp/a.wasm", "/src/main.c", "/usr/lib/mateffyos_rt.c"],
    fs,
    write: (_fd, b) => (log += dec.decode(b, { stream: true })),
    read: () => new Uint8Array(0),
    clock: (id) => (id === 0 ? BigInt(Date.now()) * 1000000n : BigInt(Math.round(performance.now() * 1e6))),
    random: (b) => crypto.getRandomValues(b),
  });
  const t0 = performance.now();
  const code = wasi.run(cc!);
  const ms = performance.now() - t0;
  return { code, log, wasm: code === 0 ? fs.read("/tmp/a.wasm") : null, ms };
}

/** Run the program from the start; replays recorded input/clock/random */
function exec() {
  const t0 = performance.now();
  let produced = 0;
  let stdinPos = 0;
  let clockAt = 0;
  let randomAt = 0;
  const wasi = new Wasi({
    args,
    fs: new MemFS([], ["/tmp", "/home"]),
    write: (fd, b) => {
      const start = produced;
      produced += b.length;
      if (produced <= shown) return;
      const fresh = start >= shown ? b : b.subarray(shown - start);
      shown = produced;
      if (shown > OUTPUT_LIMIT) throw new OutputLimit();
      emit(fd, fresh);
    },
    read: (max) => {
      if (stdinPos < stdin.length) {
        const got = stdin.subarray(stdinPos, Math.min(stdin.length, stdinPos + max));
        stdinPos += got.length;
        return got;
      }
      if (stdinEof) return new Uint8Array(0);
      throw new NeedInput();
    },
    clock: (id) => {
      if (clockAt < clockLog.length) return clockLog[clockAt++];
      // Animations busy-wait on the clock: let batched lines out meanwhile
      maybeFlush();
      const t = id === 0 ? BigInt(Date.now()) * 1000000n : BigInt(Math.round(performance.now() * 1e6));
      clockLog.push(t);
      clockAt++;
      return t;
    },
    random: (b) => {
      if (randomAt < randomLog.length && randomLog[randomAt].length === b.length) b.set(randomLog[randomAt]);
      else {
        crypto.getRandomValues(b);
        randomLog.splice(randomAt, randomLog.length, b.slice());
      }
      randomAt++;
    },
  });
  try {
    const code = wasi.run(program!);
    flush();
    post({ type: "exit", code, ms: performance.now() - t0 });
  } catch (e) {
    flush();
    if (e instanceof NeedInput) post({ type: "input" });
    else if (e instanceof OutputLimit) post({ type: "exit", code: null, ms: performance.now() - t0, error: "Output limit (4 MB) reached, program stopped." });
    else post({ type: "exit", code: null, ms: performance.now() - t0, error: trapMessage(e) });
  }
}

function trapMessage(e: unknown) {
  if (e instanceof WebAssembly.RuntimeError) {
    const m = e.message;
    if (/stack|recursion/i.test(m)) return `Crashed: stack overflow (${m})`;
    if (/out of bounds/i.test(m)) return `Crashed: invalid memory access (${m})`;
    if (/divide by zero|division/i.test(m)) return `Crashed: division by zero (${m})`;
    if (/unreachable/i.test(m)) return `Crashed: abort() / unreachable code (${m})`;
    return `Crashed: ${m}`;
  }
  if (e instanceof RangeError) return /call stack/i.test(e.message) ? `Crashed: stack overflow (recursion too deep)` : `Crashed: ${e.message}`;
  return `Internal error: ${e instanceof Error ? e.message : String(e)}`;
}

ctx.onmessage = async (e) => {
  const msg = e.data;
  try {
    if (msg.type === "init") {
      cc = msg.cc;
      sysroot = msg.files;
    } else if (msg.type === "run") {
      const c = compile(msg.source);
      if (!c.wasm) {
        post({ type: "compiled", ok: false, log: c.log, ms: c.ms });
        return;
      }
      program = await WebAssembly.compile(c.wasm as Uint8Array<ArrayBuffer>);
      post({ type: "compiled", ok: true, log: c.log, ms: c.ms, size: c.wasm.length });
      args = ["main", ...msg.args];
      stdin = new Uint8Array(0);
      stdinEof = false;
      clockLog = [];
      randomLog = [];
      shown = 0;
      exec();
    } else if (msg.type === "stdin") {
      if (msg.text === null) stdinEof = true;
      else {
        const add = new TextEncoder().encode(msg.text);
        const next = new Uint8Array(stdin.length + add.length);
        next.set(stdin);
        next.set(add, stdin.length);
        stdin = next;
      }
      exec();
    }
  } catch (err) {
    post({ type: "exit", code: null, ms: 0, error: `Internal error: ${err instanceof Error ? err.message : String(err)}` });
  }
};
