// CodeMirror theme: a dark synthwave "terminal" pane inside the lavender
// Win98 chrome, in the site's self-hosted JetBrains Mono.
import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";

const bg = "#1a1030";
const gutter = "#140b26";
const ink = "#efe3ff";
const dim = "#7d6a9c";

export const editorTheme = EditorView.theme(
  {
    "&": { height: "100%", color: ink, backgroundColor: bg, fontSize: "12.5px" },
    "&.cm-focused": { outline: "none" },
    ".cm-scroller": { fontFamily: '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace', lineHeight: "1.55", fontVariantLigatures: "none" },
    ".cm-content": { caretColor: "#ffd36b", padding: "6px 0" },
    ".cm-cursor, .cm-dropCursor": { borderLeft: "2px solid #ffd36b" },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": {
      backgroundColor: "#5b2a8a !important",
    },
    ".cm-activeLine": { backgroundColor: "#ffffff0a" },
    ".cm-gutters": { backgroundColor: gutter, color: "#5f4d80", border: "none", borderRight: "1px solid #2c1d4a" },
    ".cm-activeLineGutter": { backgroundColor: "#2a1a48", color: "#d6c4f2" },
    ".cm-lineNumbers .cm-gutterElement": { padding: "0 8px 0 6px", minWidth: "28px" },
    ".cm-matchingBracket": { backgroundColor: "#ff7ae033", outline: "1px solid #ff7ae088" },
    ".cm-nonmatchingBracket": { backgroundColor: "#f0486c55" },
    ".cm-errorLine": { backgroundColor: "#f0486c2e", boxShadow: "inset 3px 0 0 #f0486c" },
    ".cm-scrub": { backgroundColor: "#7ef9ff26", outline: "1px solid #7ef9ff88", borderRadius: "1px" },
    ".cm-placeholder": { color: dim },
  },
  { dark: true },
);

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword, t.definitionKeyword, t.modifier], color: "#ff7ae0" },
  { tag: [t.number, t.bool, t.null, t.atom], color: "#7ef9ff", fontWeight: "600" },
  { tag: [t.string, t.special(t.string), t.regexp], color: "#ffd36b" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: dim, fontStyle: "italic" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "#b9a6ff" },
  { tag: [t.definition(t.variableName)], color: "#ffffff" },
  { tag: [t.constant(t.variableName)], color: "#ffb02e" },
  { tag: [t.typeName, t.className, t.namespace], color: "#ffb02e" },
  { tag: [t.tagName], color: "#ff8fa3" },
  { tag: [t.attributeName], color: "#c8a6ff" },
  { tag: [t.propertyName], color: "#e7d7ff" },
  { tag: [t.operator, t.punctuation, t.bracket, t.angleBracket], color: "#bda9dc" },
  // CSS
  { tag: [t.unit], color: "#7ef9ff" },
  { tag: [t.color], color: "#ffd36b" },
  { tag: [t.labelName], color: "#b9a6ff" },
  { tag: t.invalid, color: "#f0486c" },
]);

export const editorHighlight = syntaxHighlighting(highlight);
