// Web Worker running the computer player's search off the main thread.
import { Searcher, type Level } from "./search";

export type AiRequest = { id: number; fen: string; level: Level; legal: string[] };
export type AiResponse = { id: number; move: string | null };

self.onmessage = (e: MessageEvent<AiRequest>) => {
  const { id, fen, level, legal } = e.data;
  let move: string | null = null;
  try {
    move = new Searcher(fen).best(level, legal);
  } catch {
    move = legal[Math.floor(Math.random() * legal.length)] ?? null;
  }
  (self as unknown as Worker).postMessage({ id, move } satisfies AiResponse);
};
