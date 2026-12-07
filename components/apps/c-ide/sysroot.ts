// Loads the compiler bundle (public/apps/c-ide/wcc.tar.gz: xcc's cc.wasm,
// its headers and libc) once per page view, only when the C IDE opens.

export const BUNDLE_URL = "/apps/c-ide/wcc.tar.gz";

export type Toolchain = { cc: WebAssembly.Module; files: [string, Uint8Array][] };

let loading: Promise<Toolchain> | null = null;

export function loadToolchain(onProgress?: (loaded: number, total: number) => void): Promise<Toolchain> {
  if (!loading) {
    loading = fetchToolchain(onProgress).catch((e) => {
      loading = null; // let the next attempt retry
      throw e;
    });
  }
  return loading;
}

async function fetchToolchain(onProgress?: (loaded: number, total: number) => void): Promise<Toolchain> {
  const res = await fetch(BUNDLE_URL);
  if (!res.ok || !res.body) throw new Error(`${res.status} ${res.statusText}`);
  const total = Number(res.headers.get("content-length")) || 160_000;
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    loaded += value.length;
    onProgress?.(loaded, Math.max(total, loaded));
  }
  let data = concat(parts);
  // A server may already have undone the gzip (Content-Encoding): check the magic
  if (data[0] === 0x1f && data[1] === 0x8b) data = await gunzip(data);
  const files = untar(data);
  const ccBytes = files.find(([p]) => p === "/usr/bin/cc")?.[1];
  if (!ccBytes) throw new Error("compiler missing from bundle");
  const cc = await WebAssembly.compile(ccBytes as Uint8Array<ArrayBuffer>);
  return { cc, files: files.filter(([p]) => p !== "/usr/bin/cc") };
}

function concat(parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

async function gunzip(data: Uint8Array) {
  const stream = new Blob([data as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Regular files from a ustar archive, as absolute paths */
function untar(data: Uint8Array): [string, Uint8Array][] {
  const dec = new TextDecoder();
  const field = (off: number, len: number) => {
    const b = data.subarray(off, off + len);
    const end = b.indexOf(0);
    return dec.decode(end < 0 ? b : b.subarray(0, end));
  };
  const out: [string, Uint8Array][] = [];
  for (let off = 0; off + 512 <= data.length; ) {
    const name = field(off, 100);
    if (!name) break;
    const size = parseInt(field(off + 124, 12).trim() || "0", 8);
    const type = String.fromCharCode(data[off + 156] || 48);
    const prefix = field(off + 345, 155);
    const path = "/" + (prefix ? prefix + "/" : "") + name.replace(/^\.\//, "");
    if (type === "0") out.push([path, data.slice(off + 512, off + 512 + size)]);
    off += 512 + Math.ceil(size / 512) * 512;
  }
  return out;
}
