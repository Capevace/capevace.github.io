// Tiny event bus between the always-loaded tray / start-menu entry and the
// lazily loaded assistant. A summon stays pending until the assistant has
// handled it, so one that arrives before the chunk has loaded isn't lost.
export type Summon = "open" | "toggle";

const subs = new Set<(kind: Summon) => void>();
let pending: Summon | null = null;

export const assistantBus = {
  emit(kind: Summon) {
    pending = kind;
    subs.forEach((fn) => fn(kind));
  },
  peek: () => pending,
  take() {
    const p = pending;
    pending = null;
    return p;
  },
  subscribe(fn: (kind: Summon) => void) {
    subs.add(fn);
    return () => {
      subs.delete(fn);
    };
  },
};
