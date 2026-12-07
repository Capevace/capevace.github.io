// A minimal WASI (wasi_snapshot_preview1) host for the C IDE worker: an
// in-memory file system, stdio routed to callbacks, args, clocks and random.
// Just enough for xcc's compiler (cc.wasm) and the programs it produces.

const E = {
  SUCCESS: 0,
  BADF: 8,
  EXIST: 20,
  INVAL: 28,
  IO: 29,
  ISDIR: 31,
  NOENT: 44,
  NOSYS: 52,
  NOTDIR: 54,
  SPIPE: 70,
} as const;

const FT = { CHAR: 2, DIR: 3, FILE: 4, STREAM: 6 } as const;
const O = { CREAT: 1, DIRECTORY: 2, EXCL: 4, TRUNC: 8 } as const;
const FDFLAG_APPEND = 1;

/** proc_exit unwinds the wasm stack with this */
export class Exit {
  constructor(public code: number) {}
}
/** thrown out of fd_read(0) when the program waits for input nobody typed yet */
export class NeedInput {}

type MemFile = { data: Uint8Array; size: number };

export class MemFS {
  files = new Map<string, MemFile>();
  dirs = new Set<string>(["/"]);

  constructor(init?: Iterable<[string, Uint8Array]>, dirs: string[] = []) {
    if (init) for (const [p, d] of init) this.write(p, d);
    for (const d of dirs) this.mkdirp(d);
  }

  mkdirp(path: string) {
    for (let p = path; p && p !== "/"; p = parent(p)) this.dirs.add(p);
  }

  write(path: string, data: Uint8Array | string) {
    const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
    this.files.set(path, { data: bytes, size: bytes.length });
    this.mkdirp(parent(path));
  }

  read(path: string): Uint8Array | null {
    const f = this.files.get(path);
    return f ? f.data.subarray(0, f.size) : null;
  }
}

const parent = (p: string) => {
  const i = p.lastIndexOf("/");
  return i <= 0 ? "/" : p.slice(0, i);
};

function normalize(path: string) {
  const out: string[] = [];
  for (const part of path.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return "/" + out.join("/");
}

type Fd =
  | { kind: "stdio"; fd: 0 | 1 | 2 }
  | { kind: "dir"; path: string; preopen?: string }
  | { kind: "file"; path: string; file: MemFile; pos: number; append: boolean };

export type WasiHost = {
  args: string[];
  fs: MemFS;
  /** stdout (1) / stderr (2) */
  write(fd: 1 | 2, bytes: Uint8Array): void;
  /** stdin: up to `max` bytes, an empty array for EOF; may throw NeedInput */
  read(max: number): Uint8Array;
  /** nanoseconds; 0 = realtime, 1 = monotonic */
  clock(id: number): bigint;
  random(buf: Uint8Array): void;
};

export class Wasi {
  private memory: WebAssembly.Memory | null = null;
  private fds: (Fd | undefined)[];
  private enc = new TextEncoder();
  private dec = new TextDecoder();

  constructor(private host: WasiHost) {
    this.fds = [
      { kind: "stdio", fd: 0 },
      { kind: "stdio", fd: 1 },
      { kind: "stdio", fd: 2 },
      { kind: "dir", path: "/", preopen: "/" },
    ];
  }

  /** Instantiate and run `_start`; returns the exit code */
  run(module: WebAssembly.Module): number {
    const instance = new WebAssembly.Instance(module, this.importsFor(module));
    this.memory = instance.exports.memory as WebAssembly.Memory;
    try {
      (instance.exports._start as () => void)();
      return 0;
    } catch (e) {
      if (e instanceof Exit) return e.code;
      throw e;
    }
  }

  private importsFor(module: WebAssembly.Module): WebAssembly.Imports {
    const impl = this.functions() as Record<string, (...a: never[]) => unknown>;
    const wasi: Record<string, unknown> = {};
    for (const imp of WebAssembly.Module.imports(module)) {
      if (imp.kind !== "function") continue;
      if (imp.module !== "wasi_snapshot_preview1") throw new Error(`unsupported import ${imp.module}.${imp.name}`);
      wasi[imp.name] = impl[imp.name] ?? (() => E.NOSYS);
    }
    return { wasi_snapshot_preview1: wasi as WebAssembly.ModuleImports };
  }

  private view() {
    return new DataView(this.memory!.buffer);
  }
  private bytes(ptr: number, len: number) {
    return new Uint8Array(this.memory!.buffer, ptr, len);
  }
  private str(ptr: number, len: number) {
    return this.dec.decode(this.bytes(ptr, len).slice());
  }

  private resolve(dirfd: number, ptr: number, len: number): string | number {
    const d = this.fds[dirfd];
    if (!d) return E.BADF;
    if (d.kind !== "dir") return E.NOTDIR;
    return normalize(d.path + "/" + this.str(ptr, len));
  }

  private writeStrings(list: string[], ptrs: number, buf: number) {
    const v = this.view();
    for (const s of list) {
      v.setUint32(ptrs, buf, true);
      ptrs += 4;
      const b = this.enc.encode(s + "\0");
      this.bytes(buf, b.length).set(b);
      buf += b.length;
    }
    return E.SUCCESS;
  }
  private sizes(list: string[], countPtr: number, sizePtr: number) {
    const v = this.view();
    v.setUint32(countPtr, list.length, true);
    v.setUint32(sizePtr, list.reduce((n, s) => n + this.enc.encode(s).length + 1, 0), true);
    return E.SUCCESS;
  }

  private filestat(ptr: number, type: number, size: number) {
    const v = this.view();
    this.bytes(ptr, 64).fill(0);
    v.setUint8(ptr + 16, type);
    v.setBigUint64(ptr + 24, 1n, true);
    v.setBigUint64(ptr + 32, BigInt(size), true);
    return E.SUCCESS;
  }

  private functions() {
    const host = this.host;
    const fs = host.fs;
    return {
      args_sizes_get: (c: number, s: number) => this.sizes(host.args, c, s),
      args_get: (p: number, b: number) => this.writeStrings(host.args, p, b),
      environ_sizes_get: (c: number, s: number) => this.sizes([], c, s),
      environ_get: () => E.SUCCESS,

      clock_res_get: (_id: number, ptr: number) => {
        this.view().setBigUint64(ptr, 1000n, true);
        return E.SUCCESS;
      },
      clock_time_get: (id: number, _precision: bigint, ptr: number) => {
        this.view().setBigUint64(ptr, host.clock(id), true);
        return E.SUCCESS;
      },
      random_get: (ptr: number, len: number) => {
        const b = new Uint8Array(len);
        host.random(b);
        this.bytes(ptr, len).set(b);
        return E.SUCCESS;
      },
      proc_exit: (code: number) => {
        throw new Exit(code);
      },
      sched_yield: () => E.SUCCESS,

      fd_write: (fd: number, iovs: number, n: number, outPtr: number) => {
        const f = this.fds[fd];
        if (!f || f.kind === "dir") return E.BADF;
        const v = this.view();
        let total = 0;
        for (let i = 0; i < n; i++) {
          const p = v.getUint32(iovs + i * 8, true);
          const len = v.getUint32(iovs + i * 8 + 4, true);
          if (!len) continue;
          const chunk = this.bytes(p, len).slice();
          if (f.kind === "stdio") {
            if (f.fd === 0) return E.BADF;
            host.write(f.fd, chunk);
          } else {
            if (f.append) f.pos = f.file.size;
            const end = f.pos + len;
            if (end > f.file.data.length) {
              const grown = new Uint8Array(Math.max(end, f.file.data.length * 2, 256));
              grown.set(f.file.data.subarray(0, f.file.size));
              f.file.data = grown;
            }
            f.file.data.set(chunk, f.pos);
            f.pos = end;
            f.file.size = Math.max(f.file.size, end);
          }
          total += len;
        }
        this.view().setUint32(outPtr, total, true);
        return E.SUCCESS;
      },

      fd_read: (fd: number, iovs: number, n: number, outPtr: number) => {
        const f = this.fds[fd];
        if (!f || f.kind === "dir") return E.BADF;
        if (f.kind === "stdio" && f.fd !== 0) return E.BADF;
        const v = this.view();
        let total = 0;
        for (let i = 0; i < n; i++) {
          const p = v.getUint32(iovs + i * 8, true);
          const len = v.getUint32(iovs + i * 8 + 4, true);
          if (!len) continue;
          let got: Uint8Array;
          if (f.kind === "stdio") {
            // stdin: one read returns what is there (like a pipe), so don't
            // ask again for later iovecs once something arrived
            if (total > 0) break;
            got = host.read(len);
          } else {
            got = f.file.data.subarray(f.pos, Math.min(f.file.size, f.pos + len));
            f.pos += got.length;
          }
          this.bytes(p, got.length).set(got);
          total += got.length;
          if (got.length < len) break;
        }
        this.view().setUint32(outPtr, total, true);
        return E.SUCCESS;
      },

      fd_seek: (fd: number, offset: bigint, whence: number, outPtr: number) => {
        const f = this.fds[fd];
        if (!f) return E.BADF;
        if (f.kind !== "file") return E.SPIPE;
        const base = whence === 0 ? 0 : whence === 1 ? f.pos : f.file.size;
        const pos = base + Number(offset);
        if (pos < 0) return E.INVAL;
        f.pos = pos;
        this.view().setBigUint64(outPtr, BigInt(pos), true);
        return E.SUCCESS;
      },
      fd_tell: (fd: number, outPtr: number) => {
        const f = this.fds[fd];
        if (!f) return E.BADF;
        if (f.kind !== "file") return E.SPIPE;
        this.view().setBigUint64(outPtr, BigInt(f.pos), true);
        return E.SUCCESS;
      },
      fd_close: (fd: number) => {
        if (!this.fds[fd] || fd < 3) return fd < 3 ? E.SUCCESS : E.BADF;
        this.fds[fd] = undefined;
        return E.SUCCESS;
      },
      fd_sync: () => E.SUCCESS,
      fd_datasync: () => E.SUCCESS,

      fd_fdstat_get: (fd: number, ptr: number) => {
        const f = this.fds[fd];
        if (!f) return E.BADF;
        const v = this.view();
        this.bytes(ptr, 24).fill(0);
        v.setUint8(ptr, f.kind === "stdio" ? FT.CHAR : f.kind === "dir" ? FT.DIR : FT.FILE);
        v.setBigUint64(ptr + 8, 0xffffffffffffffffn, true);
        v.setBigUint64(ptr + 16, 0xffffffffffffffffn, true);
        return E.SUCCESS;
      },
      fd_fdstat_set_flags: () => E.SUCCESS,
      fd_filestat_get: (fd: number, ptr: number) => {
        const f = this.fds[fd];
        if (!f) return E.BADF;
        // stdio reports as a stream so xcc's libc treats short reads like a
        // pipe (wait for more) instead of end of file
        if (f.kind === "stdio") return this.filestat(ptr, FT.STREAM, 0);
        if (f.kind === "dir") return this.filestat(ptr, FT.DIR, 0);
        return this.filestat(ptr, FT.FILE, f.file.size);
      },

      fd_prestat_get: (fd: number, ptr: number) => {
        const f = this.fds[fd];
        if (!f || f.kind !== "dir" || !f.preopen) return E.BADF;
        const v = this.view();
        v.setUint32(ptr, 0, true);
        v.setUint32(ptr + 4, this.enc.encode(f.preopen).length, true);
        return E.SUCCESS;
      },
      fd_prestat_dir_name: (fd: number, ptr: number, len: number) => {
        const f = this.fds[fd];
        if (!f || f.kind !== "dir" || !f.preopen) return E.BADF;
        this.bytes(ptr, len).set(this.enc.encode(f.preopen).subarray(0, len));
        return E.SUCCESS;
      },

      path_open: (
        dirfd: number,
        _dirflags: number,
        ptr: number,
        len: number,
        oflags: number,
        _rb: bigint,
        _ri: bigint,
        fdflags: number,
        outPtr: number,
      ) => {
        const path = this.resolve(dirfd, ptr, len);
        if (typeof path === "number") return path;
        let file = fs.files.get(path);
        if (fs.dirs.has(path)) {
          if (oflags & (O.CREAT | O.TRUNC) && !(oflags & O.DIRECTORY)) return E.ISDIR;
          this.fds.push({ kind: "dir", path });
        } else {
          if (oflags & O.DIRECTORY) return file ? E.NOTDIR : E.NOENT;
          if (file && oflags & O.EXCL && oflags & O.CREAT) return E.EXIST;
          if (!file) {
            if (!(oflags & O.CREAT)) return E.NOENT;
            if (!fs.dirs.has(parent(path))) return E.NOENT;
            file = { data: new Uint8Array(0), size: 0 };
            fs.files.set(path, file);
          }
          if (oflags & O.TRUNC) file.size = 0;
          this.fds.push({ kind: "file", path, file, pos: 0, append: !!(fdflags & FDFLAG_APPEND) });
        }
        this.view().setUint32(outPtr, this.fds.length - 1, true);
        return E.SUCCESS;
      },
      path_filestat_get: (dirfd: number, _flags: number, ptr: number, len: number, out: number) => {
        const path = this.resolve(dirfd, ptr, len);
        if (typeof path === "number") return path;
        if (fs.dirs.has(path)) return this.filestat(out, FT.DIR, 0);
        const f = fs.files.get(path);
        return f ? this.filestat(out, FT.FILE, f.size) : E.NOENT;
      },
      path_unlink_file: (dirfd: number, ptr: number, len: number) => {
        const path = this.resolve(dirfd, ptr, len);
        if (typeof path === "number") return path;
        if (fs.dirs.has(path)) return E.ISDIR;
        return fs.files.delete(path) ? E.SUCCESS : E.NOENT;
      },
      path_create_directory: (dirfd: number, ptr: number, len: number) => {
        const path = this.resolve(dirfd, ptr, len);
        if (typeof path === "number") return path;
        if (fs.dirs.has(path) || fs.files.has(path)) return E.EXIST;
        fs.dirs.add(path);
        return E.SUCCESS;
      },
      path_remove_directory: (dirfd: number, ptr: number, len: number) => {
        const path = this.resolve(dirfd, ptr, len);
        if (typeof path === "number") return path;
        return fs.dirs.delete(path) ? E.SUCCESS : E.NOENT;
      },
      path_rename: (fd1: number, p1: number, l1: number, fd2: number, p2: number, l2: number) => {
        const a = this.resolve(fd1, p1, l1);
        const b = this.resolve(fd2, p2, l2);
        if (typeof a === "number") return a;
        if (typeof b === "number") return b;
        const f = fs.files.get(a);
        if (!f) return E.NOENT;
        fs.files.delete(a);
        fs.files.set(b, f);
        return E.SUCCESS;
      },
    };
  }
}
