// Calculator: the Windows 98 Calculator, Standard view. Grey 3D buttons,
// blue digits, red operators, the "M" memory box, the trailing decimal point.
import React, { useEffect, useReducer, useRef, useState } from "react";
import type { AppProps } from "../registry";
import { MenuBar, type MenuDef } from "../snake/MenuBar";
import "../snake/snake.css";
import { display, initial, keyFor, press, type Key } from "./engine";
import "./calc.css";

type Btn = { label: string; key: Key; tone: "red" | "blue"; hint?: string; wide?: boolean };

const B = (label: string, key: Key, tone: "red" | "blue", hint?: string): Btn => ({ label, key, tone, hint });
const d = (n: string) => B(n, { k: "digit", d: n }, "blue");

const TOP: Btn[] = [
  { ...B("Backspace", { k: "back" }, "red", "Backspace"), wide: true },
  { ...B("CE", { k: "ce" }, "red", "Del"), wide: true },
  { ...B("C", { k: "c" }, "red", "Esc"), wide: true },
];

const MEM: Btn[] = [
  B("MC", { k: "mc" }, "red", "Ctrl+L"),
  B("MR", { k: "mr" }, "red", "Ctrl+R"),
  B("MS", { k: "ms" }, "red", "Ctrl+M"),
  B("M+", { k: "mplus" }, "red", "Ctrl+P"),
];

const PAD: Btn[][] = [
  [d("7"), d("8"), d("9"), B("/", { k: "op", op: "/" }, "red"), B("sqrt", { k: "sqrt" }, "blue", "@")],
  [d("4"), d("5"), d("6"), B("*", { k: "op", op: "*" }, "red"), B("%", { k: "pct" }, "blue", "%")],
  [d("1"), d("2"), d("3"), B("-", { k: "op", op: "-" }, "red"), B("1/x", { k: "inv" }, "blue", "R")],
  [d("0"), B("+/-", { k: "neg" }, "blue", "F9"), B(".", { k: "dot" }, "blue"), B("+", { k: "op", op: "+" }, "red"), B("=", { k: "eq" }, "red", "Enter")],
];

const Calculator: React.FC<AppProps> = ({ active, close }) => {
  const [calc, dispatch] = useReducer(press, initial);
  const [grouping, setGrouping] = useState(false);
  const [about, setAbout] = useState(false);
  const [down, setDown] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Typing works while the window is active
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest?.("input, textarea, [contenteditable]")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
        void navigator.clipboard?.writeText(shown.replace(/\.$/, "")).catch(() => {});
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") return; // paste event below
      const k = keyFor(e.key, e);
      if (!k) return;
      e.preventDefault();
      dispatch(k);
      flash(labelOf(k));
    };
    const onPaste = (e: ClipboardEvent) => {
      const text = e.clipboardData?.getData("text") ?? "";
      if (text) dispatch({ k: "paste", text });
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("paste", onPaste);
    };
  });

  const flashT = useRef<number>(0);
  const flash = (label: string | null) => {
    if (!label) return;
    setDown(label);
    window.clearTimeout(flashT.current);
    flashT.current = window.setTimeout(() => setDown(null), 110);
  };
  useEffect(() => () => window.clearTimeout(flashT.current), []);

  const raw = display(calc);
  const shown = grouping && !calc.error ? group(raw) : raw;

  const menus: MenuDef[] = [
    {
      label: "Edit",
      items: [
        { label: "Copy", key: "Ctrl+C", onSelect: () => void navigator.clipboard?.writeText(shown.replace(/\.$/, "")).catch(() => {}) },
        {
          label: "Paste",
          key: "Ctrl+V",
          onSelect: () =>
            void navigator.clipboard
              ?.readText()
              .then((text) => dispatch({ k: "paste", text }))
              .catch(() => {}),
        },
      ],
    },
    {
      label: "View",
      items: [
        { label: "• Standard", onSelect: () => {} },
        "sep",
        { label: `${grouping ? "✓ " : ""}Digit grouping`, onSelect: () => setGrouping((g) => !g) },
      ],
    },
    {
      label: "Help",
      items: [{ label: "About Calculator", onSelect: () => setAbout(true) }],
    },
  ];

  const button = (b: Btn) => (
    <button
      key={b.label}
      type="button"
      className={`calc-btn calc-${b.tone} ${b.wide ? "calc-wide" : ""} ${down === b.label ? "is-down" : ""}`}
      title={b.hint}
      tabIndex={-1}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => dispatch(b.key)}
    >
      {b.label}
    </button>
  );

  return (
    <div className="calc-root" ref={rootRef}>
      <MenuBar menus={menus} />
      <div className="calc-face">
        <output className="calc-display" aria-live="polite" aria-label="Display">
          {shown}
        </output>
        <div className="calc-row calc-toprow">
          <div className="calc-mem" aria-label={calc.memory !== 0 ? "Memory in use" : "Memory empty"}>
            {calc.memory !== 0 ? "M" : ""}
          </div>
          {TOP.map(button)}
        </div>
        <div className="calc-grid">
          <div className="calc-memcol">{MEM.map(button)}</div>
          <div className="calc-pad">{PAD.flat().map(button)}</div>
        </div>
      </div>
      {about && (
        <div className="calc-about-back" onClick={() => setAbout(false)}>
          <div className="calc-about" role="dialog" aria-label="About Calculator" onClick={(e) => e.stopPropagation()}>
            <div className="calc-about-title">About Calculator</div>
            <div className="calc-about-body">
              <p className="font-bold">MateffyOS Calculator</p>
              <p>Version 4.10.1998</p>
              <p>Copyright © 1998–2026 Lukas Mateffy</p>
              <p className="calc-about-small">Physical memory available to MateffyOS: all of it. Floating point: IEEE 754, rounded to 16 digits so you never have to see 0.30000000000000004.</p>
              <div className="calc-about-ok">
                <button type="button" className="calc-btn calc-plain" onClick={() => setAbout(false)} autoFocus>
                  OK
                </button>
                <button type="button" className="calc-btn calc-plain" onClick={close}>
                  Exit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function labelOf(k: Key): string | null {
  switch (k.k) {
    case "digit":
      return k.d;
    case "op":
      return k.op;
    case "eq":
      return "=";
    case "dot":
      return ".";
    case "back":
      return "Backspace";
    case "ce":
      return "CE";
    case "c":
      return "C";
    case "sqrt":
      return "sqrt";
    case "pct":
      return "%";
    case "inv":
      return "1/x";
    case "neg":
      return "+/-";
    case "mc":
      return "MC";
    case "mr":
      return "MR";
    case "ms":
      return "MS";
    case "mplus":
      return "M+";
    default:
      return null;
  }
}

/** 1234567.5 -> 1,234,567.5 */
function group(s: string): string {
  if (s.includes("e")) return s;
  const neg = s.startsWith("-");
  const [int, frac] = (neg ? s.slice(1) : s).split(".");
  return `${neg ? "-" : ""}${int.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${frac ?? ""}`;
}

export default Calculator;
