// CodeMirror 6 setup for the C IDE: C syntax, a Win98-lavender theme and
// error-line markers for compiler diagnostics.
import { cpp } from "@codemirror/lang-cpp";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { EditorState, Prec, StateEffect, StateField, type Extension } from "@codemirror/state";
import {
  Decoration,
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  type DecorationSet,
} from "@codemirror/view";
import { tags as t } from "@lezer/highlight";

export type Diagnostic = { line: number; message: string };

export const setDiagnostics = StateEffect.define<Diagnostic[]>();

const errorLines = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const e of tr.effects) {
      if (!e.is(setDiagnostics)) continue;
      const seen = new Set<number>();
      const marks = [];
      for (const d of e.value) {
        if (d.line < 1 || d.line > tr.state.doc.lines || seen.has(d.line)) continue;
        seen.add(d.line);
        const line = tr.state.doc.line(d.line);
        marks.push(
          Decoration.line({
            class: "cide-errline",
            attributes: { title: e.value.filter((x) => x.line === d.line).map((x) => x.message).join("\n") },
          }).range(line.from),
        );
      }
      deco = Decoration.set(marks.sort((a, b) => a.from - b.from));
    }
    // editing a line clears its marker
    if (tr.docChanged && deco.size) {
      const touched: number[] = [];
      tr.changes.iterChangedRanges((_fa, _ta, from, to) => {
        touched.push(from, to);
      });
      deco = deco.update({
        filter: (from) => {
          for (let i = 0; i < touched.length; i += 2) {
            const a = tr.state.doc.lineAt(touched[i]).from;
            const b = tr.state.doc.lineAt(touched[i + 1]).to;
            if (from >= a && from <= b) return false;
          }
          return true;
        },
      });
    }
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.modifier], color: "#7a2fc0", fontWeight: "700" },
  { tag: [t.typeName, t.standard(t.typeName)], color: "#1d6a8a", fontWeight: "600" },
  { tag: [t.processingInstruction, t.meta, t.macroName], color: "#b8326f" },
  { tag: [t.string, t.special(t.string), t.character], color: "#a24400" },
  { tag: [t.number, t.bool, t.null, t.atom], color: "#c2185b" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: "#8573a0", fontStyle: "italic" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "#2b1055" },
  { tag: [t.propertyName], color: "#4a3570" },
  { tag: [t.escape], color: "#d4418e" },
  { tag: [t.invalid], color: "#fff", backgroundColor: "#d4418e" },
]);

const theme = EditorView.theme({
  "&": {
    height: "100%",
    backgroundColor: "#fffaff",
    color: "#1e1433",
    fontSize: "13px",
  },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": {
    fontFamily: '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace',
    lineHeight: "1.45",
  },
  ".cm-content": { caretColor: "#7a2fc0", padding: "4px 0" },
  ".cm-cursor, .cm-dropCursor": { borderLeft: "2px solid #7a2fc0" },
  ".cm-gutters": {
    backgroundColor: "#e6dcee",
    color: "#8573a0",
    borderRight: "1px solid #9583ad",
  },
  ".cm-lineNumbers .cm-gutterElement": { padding: "0 6px 0 8px", minWidth: "26px" },
  ".cm-activeLine": { backgroundColor: "#f4eef8" },
  ".cm-activeLineGutter": { backgroundColor: "#d9cde5", color: "#1e1433" },
  "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, ::selection": {
    backgroundColor: "#d8c2f0 !important",
  },
  ".cm-matchingBracket": { backgroundColor: "#f6d2ee", outline: "1px solid #d4418e" },
  ".cide-errline": {
    backgroundColor: "#ffe1ea",
    backgroundImage: "linear-gradient(90deg, #d4418e 0 3px, transparent 3px)",
  },
});

export function createEditor(parent: HTMLElement, doc: string, opts: { onRun: () => void; onChange: (doc: string) => void }) {
  const extensions: Extension[] = [
    lineNumbers(),
    highlightActiveLineGutter(),
    highlightActiveLine(),
    history(),
    drawSelection(),
    indentOnInput(),
    bracketMatching(),
    indentUnit.of("    "),
    EditorState.tabSize.of(4),
    cpp(),
    syntaxHighlighting(highlight),
    errorLines,
    theme,
    Prec.highest(
      keymap.of([
        { key: "Mod-Enter", run: () => (opts.onRun(), true) },
        { key: "F5", run: () => (opts.onRun(), true) },
      ]),
    ),
    keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
    EditorView.contentAttributes.of({ "aria-label": "C source code", spellcheck: "false", autocapitalize: "off", autocorrect: "off" }),
    EditorView.updateListener.of((u) => {
      if (u.docChanged) opts.onChange(u.state.doc.toString());
    }),
  ];
  return new EditorView({ parent, state: EditorState.create({ doc, extensions }) });
}

export function replaceDoc(view: EditorView, doc: string) {
  view.dispatch({
    changes: { from: 0, to: view.state.doc.length, insert: doc },
    selection: { anchor: 0 },
    effects: [setDiagnostics.of([]), EditorView.scrollIntoView(0)],
  });
}

export function goToLine(view: EditorView, line: number, col = 1) {
  const l = view.state.doc.line(Math.max(1, Math.min(view.state.doc.lines, line)));
  const pos = Math.min(l.to, l.from + Math.max(0, col - 1));
  view.dispatch({ selection: { anchor: pos }, effects: EditorView.scrollIntoView(pos, { y: "center" }) });
  view.focus();
}
