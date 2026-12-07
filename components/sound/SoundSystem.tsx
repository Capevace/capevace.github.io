import { useEffect, useRef } from "react";
import { sound } from "./engine";

// Wires the soundscape into the site:
// - every button / link / [role=button] gets a hover tick and a press click
//   (one delegated listener on the document, nothing per element)
// - desktop routes (MateffyOS) boot with dial-up, then the office ambience;
//   the synthwave music fades out there and back in on the other pages
// Silent while the site's sound toggle is off.

const DESKTOP_ROUTES = ["/about", "/projects", "/contact", "/research", "/privacy"];
const INTERACTIVE = 'button, a[href], [role="button"], [role="tab"], [role="menuitem"], summary, label[for], select';

const MUSIC_VOLUME = 0.5;

export function SoundSystem({
  enabled,
  location,
  musicRef,
  gainRef,
}: {
  enabled: boolean;
  location: string;
  musicRef: React.RefObject<HTMLAudioElement | null>;
  /** The music's gain node (App.tsx); audio.volume is read-only on iOS */
  gainRef?: React.RefObject<GainNode | null>;
}) {
  const desktop = DESKTOP_ROUTES.some((r) => location === r || location.startsWith(r + "/"));

  useEffect(() => {
    sound.setEnabled(enabled);
  }, [enabled]);

  useEffect(() => {
    sound.setDesktop(desktop);
  }, [desktop]);

  // Fade the background music out on the desktop, back in elsewhere: an
  // exponential approach with a 0.25 s time constant, then pause when silent
  const fade = useRef(0);
  useEffect(() => {
    const el = musicRef.current;
    if (!el) return;
    const target = desktop ? 0 : MUSIC_VOLUME;
    window.clearInterval(fade.current);
    window.clearTimeout(fade.current);
    if (!enabled) return;
    // on the home page (and other non-desktop pages) the music plays, fading in
    if (!desktop && el.paused) void el.play().catch(() => {});
    const g = gainRef?.current;
    if (g) {
      const now = g.context.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.setTargetAtTime(target, now, 0.25);
      if (target === 0) fade.current = window.setTimeout(() => el.pause(), 1300);
      return () => window.clearTimeout(fade.current);
    }
    fade.current = window.setInterval(() => {
      const v = el.volume + (target - el.volume) * 0.18;
      if (Math.abs(v - target) < 0.01) {
        el.volume = target;
        window.clearInterval(fade.current);
        if (target === 0) el.pause();
      } else el.volume = v;
    }, 50);
    return () => window.clearInterval(fade.current);
  }, [desktop, enabled, musicRef, gainRef]);

  // Delegated hover + click sounds
  useEffect(() => {
    let lastHovered: Element | null = null;
    const over = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = (e.target as Element | null)?.closest?.(INTERACTIVE);
      if (el && el !== lastHovered && !(el as HTMLButtonElement).disabled) sound.hover();
      lastHovered = el ?? null;
    };
    const down = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.(INTERACTIVE);
      if (el && !(el as HTMLButtonElement).disabled) sound.click();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const el = (e.target as Element | null)?.closest?.(INTERACTIVE);
      if (el && !e.repeat) sound.click();
    };
    document.addEventListener("pointerover", over, { passive: true });
    document.addEventListener("pointerdown", down, { passive: true });
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, []);

  return null;
}
