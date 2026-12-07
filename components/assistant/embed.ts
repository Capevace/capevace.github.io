// Clippo's "brain cells": Model2Vec potion-base-2M, a static embedding
// model (29,528 WordPiece tokens × 64 dims, 7.5 MB of float32), run in plain
// TypeScript: no ONNX runtime, no WASM. A sentence embedding is the mean of
// its tokens' vectors, normalized; that's the whole model.
//
// Files are served by this site (public/assistant/brain: minishlab/potion-
// base-2M at revision 389b9f6, MIT licensed; it used to come straight from
// Hugging Face, which handed visitors' IP addresses to a US company), loaded
// only after the visitor agreed, and kept in Cache Storage so later visits
// load from disk. Everything here is cheap enough for the main thread (measured:
// parsing ~2-5 ms once, a query embedding well under 1 ms), so no worker.

const BASE = "/assistant/brain/";
const FILES = { model: `${BASE}model.safetensors`, vocab: `${BASE}vocab.txt` };
const CACHE = "mateffyos-clippo-brain-v2";
/** approximate download size, for the consent button */
export const BRAIN_MB = 7.8;

export interface Embedder {
  embed(text: string): Float32Array;
  dim: number;
}

async function cached(url: string, onBytes: (n: number) => void): Promise<ArrayBuffer> {
  // the copy downloaded from Hugging Face by earlier versions
  if (typeof caches !== "undefined") void caches.delete("mateffyos-clippo-brain-v1").catch(() => undefined);
  const cache = typeof caches !== "undefined" ? await caches.open(CACHE).catch(() => null) : null;
  const hit = await cache?.match(url);
  if (hit) {
    const buf = await hit.arrayBuffer();
    onBytes(buf.byteLength);
    return buf;
  }
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status} for ${url}`);
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    n += value.byteLength;
    onBytes(value.byteLength);
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.byteLength;
  }
  await cache?.put(url, new Response(out.slice().buffer)).catch(() => undefined);
  return out.buffer;
}

/** Is the brain already on this device? (no consent needed then) */
export async function brainCached(): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  try {
    const c = await caches.open(CACHE);
    return !!(await c.match(FILES.model)) && !!(await c.match(FILES.vocab));
  } catch {
    return false;
  }
}

// ── tokenizer: BERT normalizer + pre-tokenizer + WordPiece (bge-base-en-v1.5 vocab) ──

const isPunct = (ch: string) => /[\p{P}\p{S}]/u.test(ch);

function wordsOf(text: string): string[] {
  const norm = text
    .replace(/[\u0000�\p{Cc}]/gu, " ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "");
  const out: string[] = [];
  for (const chunk of norm.split(/\s+/)) {
    let cur = "";
    for (const ch of chunk) {
      if (isPunct(ch)) {
        if (cur) out.push(cur);
        out.push(ch);
        cur = "";
      } else cur += ch;
    }
    if (cur) out.push(cur);
  }
  return out;
}

function wordPiece(word: string, vocab: Map<string, number>, out: number[]) {
  if (word.length > 100) return;
  const ids: number[] = [];
  let start = 0;
  while (start < word.length) {
    let end = word.length;
    let id: number | undefined;
    while (start < end) {
      const piece = (start > 0 ? "##" : "") + word.slice(start, end);
      id = vocab.get(piece);
      if (id !== undefined) break;
      end--;
    }
    if (id === undefined) return; // whole word is [UNK]: Model2Vec drops it
    ids.push(id);
    start = end;
  }
  out.push(...ids);
}

function parseSafetensors(buf: ArrayBuffer): { data: Float32Array; rows: number; dim: number } {
  const view = new DataView(buf);
  const headerLen = Number(view.getBigUint64(0, true));
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, headerLen)));
  const t = header.embeddings ?? Object.values(header).find((v) => (v as { shape?: number[] }).shape);
  if (!t || t.dtype !== "F32") throw new Error("unexpected tensor format");
  const [rows, dim] = t.shape as [number, number];
  const start = 8 + headerLen + t.data_offsets[0];
  // copy into an aligned buffer (the data offset isn't necessarily 4-aligned)
  const data = new Float32Array(buf.slice(start, start + rows * dim * 4));
  return { data, rows, dim };
}

/** Build the embedder from the raw files (also used by the test suite) */
export function buildEmbedder(modelBuf: ArrayBuffer, vocabText: string): Embedder {
  const vocab = new Map<string, number>();
  vocabText.split("\n").forEach((tok, i) => tok && vocab.set(tok.replace(/\r$/, ""), i));
  const { data, dim } = parseSafetensors(modelBuf);
  return {
    dim,
    embed(text: string) {
      const ids: number[] = [];
      for (const w of wordsOf(text)) wordPiece(w, vocab, ids);
      const v = new Float32Array(dim);
      if (!ids.length) return v;
      for (const id of ids) {
        const o = id * dim;
        for (let j = 0; j < dim; j++) v[j] += data[o + j];
      }
      let norm = 0;
      for (let j = 0; j < dim; j++) norm += v[j] * v[j];
      norm = Math.sqrt(norm) || 1;
      for (let j = 0; j < dim; j++) v[j] /= norm;
      return v;
    },
  };
}

let loading: Promise<Embedder> | null = null;

/** Download (or read from cache) and build the embedder. Progress is 0..1. */
export function loadEmbedder(onProgress: (p: number) => void): Promise<Embedder> {
  loading ??= (async () => {
    const total = 7_559_256 + 219_690;
    let got = 0;
    const tick = (n: number) => onProgress(Math.min(1, (got += n) / total));
    const [modelBuf, vocabBuf] = await Promise.all([cached(FILES.model, tick), cached(FILES.vocab, tick)]);
    return buildEmbedder(modelBuf, new TextDecoder().decode(vocabBuf));
  })();
  loading.catch(() => (loading = null));
  return loading;
}

export const cosine = (a: Float32Array, b: Float32Array) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
};
