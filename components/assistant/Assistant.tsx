// Clippo, the MateffyOS desktop assistant: a depressed, chain-smoking pixel
// paperclip (named after the lighter) with a yellow tooltip-balloon mini
// chat. Lazy-loaded by ./index.tsx once the desktop has booted.
// - Pops up once per page after a while, or when you focus a window about a
//   project or article ("It looks like you're reading about …"), at most a
//   few times per visit, never on small screens, never after "Don't show again".
// - No generative model: ./brain.ts understands messages by example
//   utterances, entities and the chat state, and answers with hand-written
//   lines. A 7.8 MB Model2Vec embedding model sharpens the matching; it starts
//   loading the first time you click Clippo or send a message (cached after).
// - Easter eggs run as one-off effects (see runFx): smoke break, smoke alarm,
//   barrel roll, matrix rain, cigarette rain, Konami code, triple-click cough…
// - The chat is kept for the browser session (sessionStorage) across pages.
// Idle cost: nothing runs while it's hidden except one pop-up timeout and a
// keydown listener for the Konami code; all motion is one-off WAAPI.
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useMgr, useWM } from "../os/wm";
import type { PageId } from "../os/wm";
import { reducedMotion } from "../os/anim";
import { sound } from "../sound/engine";
import { spriteUrl, SPRITE, warmSprites, type Pose } from "./sprites";
import { PAGE_INFO, readWindows, subjectOf, windowSnap } from "./context";
import { brainCached, BRAIN_MB, loadEmbedder, type Embedder } from "./embed";
import { chipsFor, greeting, hookLine, NAME, think, type BrainMode, type Turn } from "./brain";
import type { Fx } from "./replies";
import { assistantBus } from "./bus";
// Inlined and injected on load: a separate CSS chunk would be preloaded from
// /assets/, but the prerendered site serves assets from /client/assets/.
import css from "./assistant.css?inline";
if (typeof document !== "undefined" && !document.getElementById("clippo-css")) {
  const style = document.createElement("style");
  style.id = "clippo-css";
  style.textContent = css;
  document.head.appendChild(style);
}

const POP_AFTER = 25_000;
/** unprompted appearances per visit */
const MAX_AUTO = 3;
/** ignore window focus right after a page switch (that's the WM, not the visitor) */
const HOOK_GRACE = 4_000;
/** how long a first message waits for the embedding brain before using keywords */
const EMBED_WAIT = 1_500;
const SMOKE_BREAK = 20_000;
const NEVER_KEY = "mateffyos.clippo";
const CHAT_KEY = "mateffyos.clippo.chat";
const CHAT_MAX = 60;
const WIDE_MQ = "(min-width: 1024px)";
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const MAIL_SUBJECT = "Hiring you (Clippo sent me)";

// per visit, survives remounts
const visit = { auto: 0, popped: new Set<string>(), hooked: new Set<string>() };

const store = {
  never() {
    try {
      return localStorage.getItem(NEVER_KEY) === "never";
    } catch {
      return false;
    }
  },
  setNever() {
    try {
      localStorage.setItem(NEVER_KEY, "never");
    } catch {
      /* private mode: just won't persist */
    }
  },
  chat(): Turn[] {
    try {
      const raw = JSON.parse(sessionStorage.getItem(CHAT_KEY) ?? "[]");
      return Array.isArray(raw) ? raw.filter((t) => t && (t.role === "user" || t.role === "assistant") && typeof t.text === "string") : [];
    } catch {
      return [];
    }
  },
  saveChat(turns: Turn[]) {
    try {
      sessionStorage.setItem(CHAT_KEY, JSON.stringify(turns.slice(-CHAT_MAX)));
    } catch {
      /* quota / private mode */
    }
  },
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Clippo "types" his answer, a few words at a time (finite) */
async function* typewriter(text: string, signal: AbortSignal) {
  await sleep(420); // dramatic drag on the cigarette
  const words = text.split(/(\s+)/);
  for (let i = 0; i < words.length && !signal.aborted; i += 4) {
    yield words.slice(i, i + 4).join("");
    await sleep(34);
  }
}

/** URLs and email addresses become links */
const LINK_RE = /(https?:\/\/[^\s)]+|[\w.+-]+@[\w-]+\.[a-z]{2,})/gi;
function Linkified({ text }: { text: string }) {
  const parts = text.split(LINK_RE);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part;
        const trail = /[.,;:]$/.test(part) ? part.slice(-1) : "";
        const clean = trail ? part.slice(0, -1) : part;
        const mail = clean.includes("@") && !clean.startsWith("http");
        return (
          <React.Fragment key={i}>
            <a href={mail ? `mailto:${clean}` : clean} target={mail ? undefined : "_blank"} rel="noopener noreferrer" className="klm-link">
              {clean.replace(/^https?:\/\//, "")}
            </a>
            {trail}
          </React.Fragment>
        );
      })}
    </>
  );
}

/** Tells the assistant when the visitor focuses a window (only chrome-level WM state) */
const WindowWatcher: React.FC<{ onActive: (id: string) => void }> = ({ onActive }) => {
  const { active, settling } = useWM();
  useEffect(() => {
    if (active && !settling) onActive(active);
  }, [active, settling, onActive]);
  return null;
};

// ── one-off visual effects (all removed when done) ──────────────────────────

/** Pixel cigarettes falling across the screen, once */
function cigaretteRain() {
  const layer = document.createElement("div");
  layer.className = "klm-rain";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);
  const anims: Animation[] = [];
  for (let i = 0; i < 26; i++) {
    const c = document.createElement("i");
    c.style.left = `${Math.random() * 100}%`;
    layer.appendChild(c);
    const rot = Math.random() * 360;
    anims.push(
      c.animate(
        [
          { transform: `translateY(-40px) rotate(${rot}deg)` },
          { transform: `translateY(${window.innerHeight + 60}px) rotate(${rot + (Math.random() < 0.5 ? -1 : 1) * 260}deg)` },
        ],
        { duration: 1600 + Math.random() * 1400, delay: Math.random() * 900, easing: "cubic-bezier(0.4, 0, 0.9, 0.6)", fill: "backwards" },
      ),
    );
  }
  Promise.all(anims.map((a) => a.finished.catch(() => undefined))).then(() => layer.remove());
}

/** A short burst of green "digital rain" over the balloon */
function matrixRain(host: HTMLElement | null) {
  if (!host) return;
  const layer = document.createElement("div");
  layer.className = "klm-matrix";
  layer.setAttribute("aria-hidden", "true");
  const glyphs = "ｱｲｳｴｵｶｷｸｹｺ01ｻｼｽｾｿﾀﾁﾂﾃﾄ0101ﾅﾆﾇﾈﾉ";
  for (let i = 0; i < 16; i++) {
    const col = document.createElement("span");
    col.textContent = Array.from({ length: 14 }, () => glyphs[Math.floor(Math.random() * glyphs.length)]).join("\n");
    col.style.left = `${(i / 16) * 100}%`;
    layer.appendChild(col);
    col.animate([{ transform: "translateY(-100%)" }, { transform: "translateY(110%)" }], {
      duration: 1100 + Math.random() * 700,
      delay: Math.random() * 400,
      easing: "linear",
      fill: "both",
    });
  }
  host.appendChild(layer);
  layer.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 2200 }).finished.then(
    () => layer.remove(),
    () => layer.remove(),
  );
}

type Embed = { state: "none" | "loading" | "ready" | "failed"; progress: number };

export const Assistant: React.FC<{ route: PageId | null; ready: boolean }> = ({ route, ready }) => {
  const mgr = useMgr();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [away, setAway] = useState(false);
  const [pose, setPose] = useState<Pose>("idle");
  const [chat, setChat] = useState<Turn[]>(store.chat);
  const [live, setLive] = useState<{ text: string; thinking: boolean } | null>(null);
  const [chips, setChips] = useState<string[]>([]);
  const [announce, setAnnounce] = useState("");
  const [never, setNever] = useState(store.never);
  const [embed, setEmbed] = useState<Embed>({ state: "none", progress: 0 });
  const [input, setInput] = useState("");

  const rootRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLElement>(null);
  const charRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const timers = useRef<number[]>([]);
  const focusOnOpen = useRef(false);
  const leaving = useRef(false);
  const routeAt = useRef(Date.now());
  const routeRef = useRef(route);
  routeRef.current = route;
  const chatRef = useRef(chat);
  chatRef.current = chat;
  const id = useId();

  useEffect(() => store.saveChat(chat), [chat]);

  // ── brain cells ──
  const embedderRef = useRef<Embedder | null>(null);
  const embedLoad = useRef<Promise<Embedder | null> | null>(null);
  /** Load the 7.8 MB embedding model: on a click or a message, or from cache any time */
  const wakeBrainCells = useCallback(() => {
    embedLoad.current ??= (() => {
      setEmbed({ state: "loading", progress: 0 });
      let last = 0;
      return loadEmbedder((p) => {
        // a re-render per network chunk would be wasteful: 2% steps
        if (p - last >= 0.02 || p === 1) {
          last = p;
          setEmbed({ state: "loading", progress: p });
        }
      }).then(
        (e) => {
          embedderRef.current = e;
          setEmbed({ state: "ready", progress: 1 });
          return e;
        },
        () => {
          setEmbed({ state: "failed", progress: 0 });
          embedLoad.current = null;
          return null;
        },
      );
    })();
    return embedLoad.current;
  }, []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const posture = (p: Pose, thenIdleAfter?: number) => {
    setPose(p);
    if (thenIdleAfter) later(() => setPose("idle"), thenIdleAfter);
  };
  const say = (text: string) => {
    setChat((c) => [...c, { role: "assistant", text }]);
    setAnnounce(`${NAME} says: ${text}`);
  };

  // ── showing up ──
  const appear = useCallback((line: string, nextChips: string[], byUser: boolean, p: Pose = "wave") => {
    abortRef.current?.abort();
    clearTimers();
    leaving.current = false;
    focusOnOpen.current = byUser;
    warmSprites();
    setLive(null);
    setAway(false);
    setChat((c) => [...c, { role: "assistant", text: line }]);
    setChips(nextChips);
    setExpanded(true);
    setOpen(true);
    setAnnounce(`${NAME} says: ${line}`);
    if (byUser) wakeBrainCells();
    else void brainCached().then((hit) => hit && wakeBrainCells());
    sound.pop();
    posture(reducedMotion() ? "idle" : p, 1400);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // entrance animation + focus (only when the visitor summoned it)
  useEffect(() => {
    if (!open) return;
    const el = rootRef.current;
    if (el && !reducedMotion())
      el.animate(
        [
          { transform: "translateY(40px)", opacity: 0 },
          { transform: "translateY(-5px)", opacity: 1, offset: 0.7 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 380, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" },
      );
    if (focusOnOpen.current) inputRef.current?.focus({ preventScroll: true });
  }, [open]);

  // keep the newest message in view
  useLayoutEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [chat, live, expanded, open]);

  const hide = useCallback((farewell?: string, p: Pose = "sulk") => {
    if (leaving.current) return;
    leaving.current = true;
    abortRef.current?.abort();
    clearTimers();
    const hadFocus = rootRef.current?.contains(document.activeElement);
    setPose(p);
    setLive(null);
    if (farewell) setChat((c) => [...c, { role: "assistant", text: farewell }]);
    setChips([]);
    const done = () => {
      setOpen(false);
      setAway(false);
      setPose("idle");
      leaving.current = false;
      if (hadFocus) document.querySelector<HTMLElement>("[data-clippo-tray]")?.focus();
    };
    const el = rootRef.current;
    if (!el || reducedMotion()) return done();
    el.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(48px)", opacity: 0 }], {
      duration: 280,
      delay: farewell ? 1600 : 700,
      easing: "cubic-bezier(0.5, 0, 0.75, 0)",
      fill: "forwards",
    }).finished.then(done, done);
  }, []);

  /**
   * The visitor closes it (×, Hide, Esc, the tray button, "no thanks"): gone
   * right away, no parting pose or delay, and the conversation is cleared so
   * the next visit starts fresh.
   */
  const close = useCallback(() => {
    abortRef.current?.abort();
    clearTimers();
    const hadFocus = rootRef.current?.contains(document.activeElement);
    if (rootRef.current) for (const a of rootRef.current.getAnimations()) a.cancel();
    leaving.current = false;
    setLive(null);
    setChips([]);
    setChat([]);
    setOpen(false);
    setAway(false);
    setPose("idle");
    if (hadFocus) document.querySelector<HTMLElement>("[data-clippo-tray]")?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dontShowAgain = () => {
    store.setNever();
    setNever(true);
    hide("Fine. I won't pop up on my own anymore. I'll be in the tray. Smoking. Not that you care.");
  };

  const clearChat = () => {
    abortRef.current?.abort();
    setLive(null);
    setChat([{ role: "assistant", text: "Chat cleared. I've already forgotten you. It's a gift." }]);
    setChips(chipsFor(routeRef.current));
    posture("sigh", 1200);
    inputRef.current?.focus({ preventScroll: true });
  };

  // ── easter eggs & actions ──
  const comeBack = useCallback(() => {
    clearTimers();
    setAway(false);
    setExpanded(true);
    const ch = charRef.current;
    if (ch && !reducedMotion())
      ch.animate([{ transform: "translateX(140px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 700, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" });
    posture("cough", 1600);
    say(pickLine(["*cough* I'm back. Did you miss me? Don't answer that.", "Back. That was the best 20 seconds of my day.", "*hack* *wheeze* …Okay. Where were we. Lukas. Projects. Right."]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runFx = (fx: Fx) => {
    const rm = reducedMotion();
    switch (fx.kind) {
      case "smokebreak": {
        later(() => {
          setExpanded(false);
          const ch = charRef.current;
          const go = () => {
            setAway(true);
            later(comeBack, SMOKE_BREAK);
          };
          if (ch && !rm)
            ch.animate([{ transform: "none", opacity: 1 }, { transform: "translateX(160px)", opacity: 0 }], { duration: 1200, easing: "ease-in", fill: "forwards" }).finished.then(
              () => {
                ch.getAnimations().forEach((a) => a.cancel());
                go();
              },
              go,
            );
          else go();
        }, 1300);
        break;
      }
      case "alarm":
        sound.smokeAlarm();
        if (!rm)
          bubbleRef.current?.animate([{ boxShadow: "0 0 0 3px #f0486c" }, { boxShadow: "0 0 0 3px transparent" }], { duration: 320, iterations: 3 });
        break;
      case "barrel": {
        const desk = rootRef.current?.closest(".os-desktop") as HTMLElement | null;
        if (desk && !rm) desk.animate([{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], { duration: 1100, easing: "cubic-bezier(0.6, 0, 0.3, 1)" });
        break;
      }
      case "matrix":
        if (!rm) matrixRain(bubbleRef.current);
        break;
      case "rain":
        if (!rm) cigaretteRain();
        break;
      case "vroom":
      case "cough":
        if (!rm)
          charRef.current?.animate(
            [{ transform: "none" }, { transform: "translateX(-6px) rotate(-4deg)" }, { transform: "translateX(6px) rotate(4deg)" }, { transform: "translateX(-4px)" }, { transform: "none" }],
            { duration: 420, iterations: fx.kind === "cough" ? 3 : 1 },
          );
        break;
      case "angry":
        later(() => hide(undefined, "angry"), 2600);
        break;
      case "hire": {
        const send = () => mgr.send("compose", { subject: MAIL_SUBJECT });
        send();
        void mgr.open("compose");
        later(send, 1600);
        break;
      }
      case "nav":
        later(() => mgr.s.navigate(fx.path), 700);
        break;
      case "open":
        later(() => {
          if (fx.featured) void mgr.open(fx.id);
          else {
            const send = () => mgr.send("explorer", { type: "select", id: fx.id });
            send();
            void mgr.open("explorer");
            later(send, 1600);
          }
        }, 600);
        break;
    }
  };

  // Konami code anywhere on the desktop: sunglasses + cigarette rain
  useEffect(() => {
    if (!route) return;
    let i = 0;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      i = k === KONAMI[i] ? i + 1 : k === KONAMI[0] ? 1 : 0;
      if (i < KONAMI.length) return;
      i = 0;
      const line = "↑↑↓↓←→←→BA. Synthwave mode unlocked. Free cigarettes for everyone. Don't tell Lukas.";
      if (!open) appear(line, chipsFor(routeRef.current), false, "cool");
      else {
        say(line);
        posture("cool", 4000);
      }
      if (!reducedMotion()) cigaretteRain();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, open]);

  // ── summons from the tray / start menu ──
  useEffect(() => {
    const onSummon = (kind: "open" | "toggle") => {
      if (kind === "toggle" && open && !leaving.current) return close();
      if (open && !leaving.current) {
        if (away) comeBack();
        setExpanded(true);
        inputRef.current?.focus({ preventScroll: true });
        return;
      }
      const r = routeRef.current;
      appear(
        r
          ? `*exhales* ${NAME}. Like the lighter. Ask me about Lukas, his projects or this ${PAGE_INFO[r].label} page. Or don't. I'll be here either way.`
          : `${NAME}. What.`,
        chipsFor(r),
        true,
      );
    };
    const pending = assistantBus.take();
    if (pending) onSummon(pending);
    return assistantBus.subscribe((k) => {
      assistantBus.take();
      onSummon(k);
    });
  }, [open, away, appear, hide, close, comeBack]);

  // ── unprompted pop-up, once per page ──
  const autoOk = () => !never && !open && visit.auto < MAX_AUTO && window.matchMedia(WIDE_MQ).matches;
  useEffect(() => {
    routeAt.current = Date.now();
    if (!route || !ready || !autoOk() || visit.popped.has(route)) return;
    const t = window.setTimeout(() => {
      if (document.visibilityState !== "visible" || !autoOk() || routeRef.current !== route) return;
      visit.popped.add(route);
      visit.auto++;
      appear(greeting(route), [...chipsFor(route).slice(0, 3), "No thanks"], false);
    }, POP_AFTER);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, ready, open, never]);

  // Page switched while the balloon is open: offer that page's suggestions
  const firstRoute = useRef(true);
  useEffect(() => {
    if (firstRoute.current) return void (firstRoute.current = false);
    if (open && route && !leaving.current && !live) setChips(chipsFor(route));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  // ── "It looks like you're reading about …" ──
  const onActive = useCallback(
    (winId: string) => {
      if (!autoOk() || Date.now() - routeAt.current < HOOK_GRACE || visit.hooked.has(winId)) return;
      const snap = windowSnap(winId);
      const subject = snap && subjectOf(snap);
      if (!subject) return;
      visit.hooked.add(winId);
      visit.auto++;
      if (routeRef.current) visit.popped.add(routeRef.current);
      if (subject.kind === "project") appear(hookLine("project", subject.p.name), [`What is ${subject.p.name}?`, "Tell me more", "No thanks"], false);
      else appear(hookLine("pub", subject.name), [`Summarize "${subject.name}"`, "Latest article?", "No thanks"], false);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [never, open, appear],
  );

  // ── asking ──
  const ask = async (raw: string) => {
    const q = raw.trim();
    if (/^no thanks$/i.test(q)) return close();
    wakeBrainCells();
    abortRef.current?.abort();
    clearTimers();
    const ac = new AbortController();
    abortRef.current = ac;
    const history = chatRef.current;
    const withQ: Turn[] = [...history, { role: "user", text: q || "…" }];
    setChat(withQ);
    setInput("");
    setChips([]);
    setPose("think");
    setLive({ text: "", thinking: true });

    // give the embedding model a moment if it's still on its way
    const e = embedderRef.current ?? (await Promise.race([embedLoad.current ?? Promise.resolve(null), sleep(EMBED_WAIT).then(() => null)]));
    if (ac.signal.aborted) return;
    const mode: BrainMode = e ? "embeddings" : "keywords";
    const r = think(q, history, routeRef.current, readWindows(routeRef.current), e, mode);
    if (import.meta.env.DEV) console.debug(`[clippo] ${mode} → ${r.intent} via ${r.via}${r.score ? ` (${r.score.toFixed(2)})` : ""}`, r.ref);

    let text = "";
    for await (const d of typewriter(r.text, ac.signal)) {
      if (ac.signal.aborted) return;
      text += d;
      setPose("talk");
      setLive({ text, thinking: false });
    }
    if (ac.signal.aborted) return;
    setLive(null);
    setChat([...withQ, { role: "assistant", text: r.text, ref: r.ref }]);
    setAnnounce(`${NAME} says: ${r.text}`);
    const reaction: Pose = r.pose ?? (r.intent === "unknown" ? "eyeroll" : "idle");
    if (reaction === "idle") setPose("idle");
    else posture(reaction, reaction === "walk" || r.fx?.kind === "angry" ? undefined : 1700);
    if (r.fx) runFx(r.fx);
    setChips(chipsFor(routeRef.current).filter((c) => c.toLowerCase() !== q.toLowerCase()).slice(0, 4));
  };

  // triple-click Clippo: coughing fit
  const onCharClick = (e: React.MouseEvent) => {
    wakeBrainCells();
    if (e.detail === 3) {
      setExpanded(true);
      posture("cough", 2000);
      runFx({ kind: "cough" });
      say(pickLine(["*COUGH* *HACK* *WHEEZE* …Stop poking me. I'm fine. Totally fine.", "*cough cough* Three clicks?! My lungs are imaginary but they still hurt."]));
      return;
    }
    if (e.detail === 1) setExpanded((x) => !x);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
    }
  };
  // Esc also works when focus is nowhere in particular
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (document.activeElement === document.body || !document.activeElement)) close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  useEffect(() => () => (abortRef.current?.abort(), clearTimers()), []);

  const brainInfo = () => {
    if (embed.state === "loading") {
      const pct = Math.round(embed.progress * 100);
      return (
        <span className="klm-dl">
          <span id={`${id}-dl`}>
            Loading brain cells ({BRAIN_MB} MB, cached after)… {pct}%
          </span>
          <span className="klm-progress" role="progressbar" aria-labelledby={`${id}-dl`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <span style={{ width: `${pct}%` }} />
          </span>
        </span>
      );
    }
    // no status line otherwise (only the short download progress above)
    return null;
  };

  const scale = 0.5;
  return (
    <>
      {!never && route && <WindowWatcher onActive={onActive} />}
      <div className="sr-only" role="status" aria-live="polite">
        {announce}
      </div>
      {open && (
        <div ref={rootRef} className="klm-root" onKeyDown={onKeyDown}>
          {expanded && !away && (
            <section ref={bubbleRef} className="klm-bubble" role="dialog" aria-labelledby={`${id}-t`}>
              <header className="klm-head">
                <h2 id={`${id}-t`} className="klm-title">
                  {NAME}
                </h2>
                <button type="button" className="klm-linkbtn" onClick={clearChat} title="Clear the chat">
                  Clear
                </button>
                <button type="button" className="klm-x" aria-label={`Hide ${NAME}`} title="Hide" onClick={close}>
                  ×
                </button>
              </header>
              <ol ref={logRef} className="klm-log" aria-label={`Chat with ${NAME}`} aria-busy={!!live || undefined}>
                {chat.map((t, i) => (
                  <li key={i} className="klm-msg" data-role={t.role}>
                    <span className="sr-only">{t.role === "user" ? "You: " : `${NAME}: `}</span>
                    {t.role === "assistant" ? <Linkified text={t.text} /> : t.text}
                  </li>
                ))}
                {live && (
                  <li className="klm-msg" data-role="assistant" aria-hidden="true">
                    {live.thinking ? (
                      <span className="klm-dots">
                        <i />
                        <i />
                        <i />
                      </span>
                    ) : (
                      live.text
                    )}
                  </li>
                )}
              </ol>
              {chips.length > 0 && (
                <div className="klm-chips" role="group" aria-label="Suggestions">
                  {chips.map((c) => (
                    <button key={c} type="button" className="klm-chip" onClick={() => void ask(c)}>
                      {c}
                    </button>
                  ))}
                </div>
              )}
              <form
                className="klm-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void ask(input);
                }}
              >
                <input
                  ref={inputRef}
                  className="klm-input"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask. If you must."
                  aria-label={`Message ${NAME}`}
                  maxLength={500}
                  autoComplete="off"
                  enterKeyHint="send"
                />
                <button type="submit" className="os-btn klm-small">
                  Send
                </button>
              </form>
              {brainInfo() && <div className="klm-brain">{brainInfo()}</div>}
              <div className="klm-actions">
                <button type="button" className="klm-linkbtn" onClick={close}>
                  Hide
                </button>
                {!never && (
                  <button type="button" className="klm-linkbtn" onClick={dontShowAgain}>
                    Don't show again
                  </button>
                )}
              </div>
            </section>
          )}
          {away ? (
            <button type="button" className="klm-brb" onClick={comeBack} title="Call him back">
              <b>BRB</b>
              <span>smoke break</span>
            </button>
          ) : null}
          <button
            ref={charRef}
            type="button"
            className="klm-char"
            data-away={away || undefined}
            aria-expanded={expanded}
            aria-label={expanded ? `${NAME}: collapse chat` : `${NAME}: open chat`}
            title={NAME}
            onClick={onCharClick}
          >
            <img src={spriteUrl(pose)} alt="" width={SPRITE.w * scale} height={SPRITE.h * scale} draggable={false} />
          </button>
        </div>
      )}
    </>
  );
};

let lastLine = -1;
function pickLine(xs: string[]) {
  let i = Math.floor(Math.random() * xs.length);
  if (i === lastLine) i = (i + 1) % xs.length;
  lastLine = i;
  return xs[i];
}
