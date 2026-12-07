// Asks the worker for a move. Falls back to searching on the main thread
// (after a short timeout, so the board can paint first) if workers are unavailable.
import { useCallback, useEffect, useRef } from "react";
import type { AiRequest, AiResponse } from "./ai.worker";
import type { Level } from "./search";

export function useAi() {
  const worker = useRef<Worker | null>(null);
  const pending = useRef(new Map<number, (move: string | null) => void>());
  const nextId = useRef(1);

  const spawn = useCallback(() => {
    try {
      const w = new Worker(new URL("./ai.worker.ts", import.meta.url), { type: "module" });
      w.onmessage = (e: MessageEvent<AiResponse>) => {
        pending.current.get(e.data.id)?.(e.data.move);
        pending.current.delete(e.data.id);
      };
      worker.current = w;
    } catch {
      worker.current = null;
    }
  }, []);

  useEffect(() => {
    spawn();
    return () => {
      worker.current?.terminate();
      worker.current = null;
      pending.current.clear();
    };
  }, [spawn]);

  /** Resolves with a UCI move, or null when cancelled. */
  const think = useCallback((fen: string, level: Level, legal: string[]): Promise<string | null> => {
    const id = nextId.current++;
    return new Promise((resolve) => {
      pending.current.set(id, resolve);
      const w = worker.current;
      if (w) {
        w.postMessage({ id, fen, level, legal } satisfies AiRequest);
        return;
      }
      setTimeout(async () => {
        if (!pending.current.has(id)) return;
        const { Searcher } = await import("./search");
        pending.current.delete(id);
        resolve(new Searcher(fen).best(level, legal));
      }, 30);
    });
  }, []);

  /** Abandon the running search (new game, undo): restart the worker so it is free at once. */
  const cancel = useCallback(() => {
    if (!pending.current.size) return;
    for (const resolve of pending.current.values()) resolve(null);
    pending.current.clear();
    if (worker.current) {
      worker.current.terminate();
      spawn();
    }
  }, [spawn]);

  return { think, cancel };
}
