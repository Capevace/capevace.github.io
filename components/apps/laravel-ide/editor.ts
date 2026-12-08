// CodeMirror for the Laravel IDE: one EditorView, one EditorState per file
// (each keeps its own undo history). PHP and Blade (PHP mixed into HTML),
// CSS and JS/JSON get syntax highlighting; the theme is the dark synthwave
// one of the JSX IDE.
import { php } from "@codemirror/lang-php";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { EditorState, Prec, type Extension } from "@codemirror/state";
import { drawSelection, EditorView, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";

const bg = "#1a1030";
const dim = "#7d6a9c";

const theme = EditorView.theme(
  {
    "&": { height: "100%", color: "#efe3ff", backgroundColor: bg, fontSize: "12.5px" },
    "&.cm-focused": { outline: "none" },
    ".cm-scroller": { fontFamily: '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace', lineHeight: "1.55", fontVariantLigatures: "none" },
    ".cm-content": { caretColor: "#ffd36b", padding: "6px 0" },
    ".cm-cursor, .cm-dropCursor": { borderLeft: "2px solid #ffd36b" },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": {
      backgroundColor: "#5b2a8a !important",
    },
    ".cm-activeLine": { backgroundColor: "#ffffff0a" },
    ".cm-gutters": { backgroundColor: "#140b26", color: "#5f4d80", border: "none", borderRight: "1px solid #2c1d4a" },
    ".cm-activeLineGutter": { backgroundColor: "#2a1a48", color: "#d6c4f2" },
    ".cm-lineNumbers .cm-gutterElement": { padding: "0 8px 0 6px", minWidth: "28px" },
    ".cm-matchingBracket": { backgroundColor: "#ff7ae033", outline: "1px solid #ff7ae088" },
    ".cm-nonmatchingBracket": { backgroundColor: "#f0486c55" },
  },
  { dark: true },
);

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword, t.definitionKeyword, t.modifier, t.self], color: "#ff7ae0" },
  { tag: [t.number, t.bool, t.null, t.atom], color: "#7ef9ff", fontWeight: "600" },
  { tag: [t.string, t.special(t.string), t.regexp], color: "#ffd36b" },
  { tag: [t.comment, t.lineComment, t.blockComment, t.docComment], color: dim, fontStyle: "italic" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "#b9a6ff" },
  { tag: [t.variableName, t.special(t.variableName)], color: "#ffd0f0" },
  { tag: [t.definition(t.variableName)], color: "#ffffff" },
  { tag: [t.constant(t.variableName)], color: "#ffb02e" },
  { tag: [t.typeName, t.className, t.namespace], color: "#ffb02e" },
  { tag: [t.tagName], color: "#ff8fa3" },
  { tag: [t.attributeName], color: "#c8a6ff" },
  { tag: [t.propertyName], color: "#e7d7ff" },
  { tag: [t.operator, t.punctuation, t.bracket, t.angleBracket], color: "#bda9dc" },
  { tag: [t.processingInstruction, t.meta], color: "#ff4fa3" },
  { tag: [t.unit], color: "#7ef9ff" },
  { tag: [t.color], color: "#ffd36b" },
  { tag: t.invalid, color: "#f0486c" },
]);

function language(path: string): Extension {
  if (path.endsWith(".php")) return php();
  if (path.endsWith(".css")) return css();
  if (/\.(js|mjs|json)$/.test(path)) return javascript();
  return [];
}

export function makeState(path: string, doc: string, cb: { current: { onChange: (path: string, doc: string) => void; onSave: () => void } }, readOnly = false) {
  return EditorState.create({
    doc,
    extensions: [
      lineNumbers(),
      highlightActiveLineGutter(),
      highlightActiveLine(),
      history(),
      drawSelection(),
      indentOnInput(),
      bracketMatching(),
      indentUnit.of("    "),
      EditorState.tabSize.of(4),
      EditorState.readOnly.of(readOnly),
      Prec.highest(
        keymap.of([
          { key: "Mod-s", run: () => (cb.current.onSave(), true) },
          { key: "Mod-Enter", run: () => (cb.current.onSave(), true) },
        ]),
      ),
      keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
      language(path),
      theme,
      syntaxHighlighting(highlight),
      EditorView.contentAttributes.of({ "aria-label": path, spellcheck: "false", autocapitalize: "off", autocorrect: "off" }),
      EditorView.updateListener.of((u) => {
        if (u.docChanged) cb.current.onChange(path, u.state.doc.toString());
      }),
    ],
  });
}

export function makeView(parent: HTMLElement) {
  return new EditorView({ parent });
}
