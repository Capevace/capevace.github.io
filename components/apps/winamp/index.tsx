// Winamp, via Webamp (https://github.com/captbaritone/webamp, MIT). Webamp
// draws its own windows (main, equalizer, playlist) straight onto the page, so
// this program has no MateffyOS window around it (registry: `bare`).
//
// Skins: Webamp's own Options → Skins → "Load Skin..." opens a file picker
// for .wsz files, and dropping a .wsz on the player works too. The last skin
// loaded from disk is kept in IndexedDB and used again next time. Music
// files opened with Eject or dropped in play locally; nothing is uploaded.
import React, { useEffect, useRef } from "react";
import type { AppProps } from "../registry";
import { clearSkin, loadSkin, saveSkin } from "./skinStore";

const isSkin = (f: File) => /\.(wsz|zip)$/i.test(f.name);

const Winamp: React.FC<AppProps> = ({ close }) => {
  const anchor = useRef<HTMLDivElement>(null);
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    let disposed = false;
    let instance: { dispose(): void } | null = null;
    let skinUrl: string | null = null;
    const cleanups: (() => void)[] = [];

    (async () => {
      const [{ default: Webamp }, saved] = await Promise.all([import("webamp"), loadSkin()]);
      if (disposed || !anchor.current) return;
      const phone = window.matchMedia("(max-width: 1023px)").matches;
      const webamp = new Webamp({
        initialTracks: [
          {
            url: "/assets/bg.mp3",
            metaData: { artist: "mateffy.me", title: "Background music" },
          },
        ],
        // phones: just the main window, desktop: the classic stack
        windowLayout: phone
          ? { main: { position: { top: 0, left: 0 } } }
          : {
              main: { position: { top: 0, left: 0 } },
              equalizer: { position: { top: 116, left: 0 } },
              playlist: { position: { top: 232, left: 0 }, size: { extraHeight: 2, extraWidth: 0 } },
            },
        zIndex: 285, // above program windows (280), below Clippo (290) and the taskbar (300)
        enableHotkeys: false,
        enableMediaSession: true,
      });
      instance = webamp;
      cleanups.push(webamp.onClose(() => closeRef.current()));
      // no taskbar button to come back from: minimize closes, like the window's ×
      cleanups.push(webamp.onMinimize(() => closeRef.current()));
      await webamp.renderWhenReady(anchor.current);
      if (disposed) return;
      // The saved skin goes on after the first render, so a skin file that
      // turns out broken can never keep Winamp from opening
      if (saved) {
        skinUrl = URL.createObjectURL(saved);
        webamp.setSkinFromUrl(skinUrl);
      }

      // Remember skins the visitor loads from disk (file picker or drop)
      const root = document.getElementById("webamp");
      if (!root) return;
      const remember = (files: FileList | null | undefined) => {
        const f = files && Array.from(files).find(isSkin);
        if (f) void saveSkin(f);
      };
      // Dragging a Winamp window must not select (and then drag) the page's
      // text: Webamp doesn't prevent that itself, so no selection anywhere
      // while the pointer is down on it
      const html = document.documentElement;
      const onDown = (e: PointerEvent) => {
        if (e.button !== 0) return;
        html.dataset.winampDrag = "";
        window.getSelection()?.removeAllRanges();
        const up = () => {
          delete html.dataset.winampDrag;
          window.removeEventListener("pointerup", up, true);
          window.removeEventListener("pointercancel", up, true);
        };
        window.addEventListener("pointerup", up, true);
        window.addEventListener("pointercancel", up, true);
      };
      const noSelect = (e: Event) => {
        if ("winampDrag" in html.dataset) e.preventDefault();
      };
      root.addEventListener("pointerdown", onDown, true);
      document.addEventListener("selectstart", noSelect, true);
      document.addEventListener("dragstart", noSelect, true);
      cleanups.push(() => {
        root.removeEventListener("pointerdown", onDown, true);
        document.removeEventListener("selectstart", noSelect, true);
        document.removeEventListener("dragstart", noSelect, true);
        delete html.dataset.winampDrag;
      });
      const onDrop = (e: DragEvent) => remember(e.dataTransfer?.files);
      root.addEventListener("drop", onDrop, true);
      // Webamp's file pickers are detached <input type=file> elements it
      // .click()s, so no change event ever reaches the page: listen on each
      // one as it opens, while Winamp is running
      const proto = HTMLInputElement.prototype;
      const click = proto.click;
      proto.click = function (this: HTMLInputElement) {
        if (this.type === "file" && !this.isConnected) this.addEventListener("change", () => remember(this.files), { once: true });
        return click.call(this);
      };
      cleanups.push(() => {
        proto.click = click;
        root.removeEventListener("drop", onDrop, true);
      });
      // Picking "<Base Skin>" in the Skins menu forgets the saved one
      const onClick = (e: MouseEvent) => {
        const t = e.target as HTMLElement;
        if (t.closest?.("#webamp-context-menu, .context-menu") && /base skin/i.test(t.textContent ?? "")) void clearSkin();
      };
      document.addEventListener("click", onClick, true);
      cleanups.push(() => document.removeEventListener("click", onClick, true));
    })().catch((e) => {
      console.warn("Winamp failed to start", e);
      closeRef.current();
    });

    return () => {
      disposed = true;
      cleanups.forEach((f) => f());
      try {
        instance?.dispose();
      } catch {
        /* Webamp's dispose is best effort */
      }
      document.getElementById("webamp")?.remove();
      if (skinUrl) URL.revokeObjectURL(skinUrl);
    };
  }, []);

  // Webamp centres its windows over this box (the desktop area)
  return <div ref={anchor} className="winamp-anchor" aria-hidden="true" />;
};

export default Winamp;
