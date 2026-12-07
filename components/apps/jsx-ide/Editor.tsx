// CodeMirror 6 editor for the IDE: one EditorView, one EditorState per file
// (so each tab keeps its own undo history and selection). Alt-drag on a number
// scrubs its value; Ctrl/Cmd+Enter runs.
import React, { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { EditorState, Prec, StateEffect, StateField, type Extension } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  type DecorationSet,
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { bracketMatching, indentOnInput } from "@codemirror/language";
import { javascript } from "@codemirror/lang-javascript";
import { css } from "@codemirror/lang-css";
import { editorHighlight, editorTheme } from "./theme";
import type { SourceFile } from "./compile";

export type EditorHandle = { jumpTo: (line: number, col?: number) => void; focus: () => void };

type Props = {
  /** changes whenever the files are replaced (new example, reset) */
  docKey: string;
  files: SourceFile[];
  current: string;
  errorLine: number | null;
  onChange: (name: string, code: string, scrub: boolean) => void;
  onRun: () => void;
};

// ── error line highlight ───────────────────────────────────────────────────
const setError = StateEffect.define<number | null>();
const errorField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const e of tr.effects) {
      if (!e.is(setError)) continue;
      const n = e.value;
      if (n === null || n < 1 || n > tr.state.doc.lines) deco = Decoration.none;
      else deco = Decoration.set([Decoration.line({ class: "cm-errorLine" }).range(tr.state.doc.line(n).from)]);
    }
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

// ── number scrubbing (Alt + drag) ──────────────────────────────────────────
const NUM = /(?<![\w$.])-?(?:\d+\.?\d*|\.\d+)(?![\w$])/g;
const scrubMark = Decoration.mark({ class: "cm-scrub" });
const setScrub = StateEffect.define<{ from: number; to: number } | null>();
const scrubField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const e of tr.effects) if (e.is(setScrub)) deco = e.value ? Decoration.set([scrubMark.range(e.value.from, e.value.to)]) : Decoration.none;
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

function scrubber(): Extension {
  return [
    scrubField,
    EditorView.domEventHandlers({
      mousedown(e, view) {
        if (!e.altKey || e.button !== 0) return false;
        const pos = view.posAtCoords({ x: e.clientX, y: e.clientY });
        if (pos == null) return false;
        const line = view.state.doc.lineAt(pos);
        let hit: { from: number; to: number; text: string } | null = null;
        for (const m of line.text.matchAll(NUM)) {
          const from = line.from + m.index!;
          const to = from + m[0].length;
          if (pos >= from && pos <= to) hit = { from, to, text: m[0] };
        }
        if (!hit) return false;
        e.preventDefault();
        const decimals = hit.text.includes(".") ? hit.text.split(".")[1].length : 0;
        const step = 10 ** -decimals;
        const start = Number(hit.text);
        const x0 = e.clientX;
        let { from, to } = hit;
        view.dispatch({ effects: setScrub.of({ from, to }) });
        document.body.style.cursor = "ew-resize";
        const move = (ev: MouseEvent) => {
          const steps = Math.round((ev.clientX - x0) / 3) * (ev.shiftKey ? 10 : 1);
          const text = (start + steps * step).toFixed(decimals);
          const cur = view.state.sliceDoc(from, to);
          if (text === cur) return;
          view.dispatch({ changes: { from, to, insert: text }, userEvent: "input.scrub", effects: setScrub.of({ from, to: from + text.length }) });
          to = from + text.length;
        };
        const up = () => {
          window.removeEventListener("mousemove", move);
          window.removeEventListener("mouseup", up);
          document.body.style.cursor = "";
          view.dispatch({ effects: setScrub.of(null) });
        };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up);
        return true;
      },
    }),
  ];
}

export const Editor = forwardRef<EditorHandle, Props>(function Editor({ docKey, files, current, errorLine, onChange, onRun }, ref) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const states = useRef(new Map<string, EditorState>());
  const shown = useRef<string | null>(null);
  const cb = useRef({ onChange, onRun });
  cb.current = { onChange, onRun };

  const makeState = (f: SourceFile) =>
    EditorState.create({
      doc: f.code,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        drawSelection(),
        indentOnInput(),
        bracketMatching(),
        EditorState.tabSize.of(2),
        EditorView.lineWrapping,
        Prec.highest(
          keymap.of([
            { key: "Mod-Enter", run: () => (cb.current.onRun(), true) },
            { key: "Mod-s", run: () => (cb.current.onRun(), true) },
          ]),
        ),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        f.name.endsWith(".css") ? css() : javascript({ jsx: true, typescript: /\.tsx?$/.test(f.name) }),
        editorTheme,
        editorHighlight,
        errorField,
        scrubber(),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) cb.current.onChange(f.name, u.state.doc.toString(), u.transactions.some((tr) => tr.isUserEvent("input.scrub")));
        }),
      ],
    });

  // Create the view once
  useEffect(() => {
    const view = new EditorView({ parent: hostRef.current! });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
      shown.current = null;
    };
  }, []);

  // New set of files: fresh states
  useEffect(() => {
    states.current = new Map(files.map((f) => [f.name, makeState(f)]));
    shown.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docKey]);

  // Show the current file (keeping the state of the one we leave)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    if (shown.current && shown.current !== current) states.current.set(shown.current, view.state);
    if (shown.current !== current) {
      let st = states.current.get(current);
      if (!st) {
        const f = files.find((x) => x.name === current) ?? { name: current, code: "" };
        st = makeState(f);
        states.current.set(current, st);
      }
      view.setState(st);
      shown.current = current;
    }
    view.dispatch({ effects: setError.of(errorLine) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docKey, current, errorLine]);

  useImperativeHandle(ref, () => ({
    jumpTo(line, col = 1) {
      const view = viewRef.current;
      if (!view) return;
      const l = view.state.doc.line(Math.max(1, Math.min(line, view.state.doc.lines)));
      const pos = Math.min(l.to, l.from + Math.max(0, col - 1));
      view.dispatch({ selection: { anchor: pos }, effects: EditorView.scrollIntoView(pos, { y: "center" }) });
      view.focus();
    },
    focus: () => viewRef.current?.focus(),
  }));

  return <div ref={hostRef} className="jx-editor" />;
});
