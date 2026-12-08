// Windows 98 Calculator (Standard view) semantics: immediate execution (no
// operator precedence), "=" repeats the last operation, % takes a percentage
// of the running total, the display always shows a trailing decimal point.

export type Op = "+" | "-" | "*" | "/";

export type Calc = {
  /** the text being typed or the last result, without the trailing "." */
  entry: string;
  acc: number | null;
  op: Op | null;
  /** next digit starts a new number */
  fresh: boolean;
  /** for repeated "=" */
  last: { op: Op; arg: number } | null;
  memory: number;
  error: string | null;
};

export const initial: Calc = { entry: "0", acc: null, op: null, fresh: true, last: null, memory: 0, error: null };

const MAX_DIGITS = 32;

export function format(n: number): string {
  if (!Number.isFinite(n)) return "0";
  if (Object.is(n, -0)) n = 0;
  const abs = Math.abs(n);
  if (abs !== 0 && (abs >= 1e32 || abs < 1e-16)) {
    // 1.2345e+040 style, like Calc
    const [m, e] = n.toExponential(15).split("e");
    const mant = m.replace(/0+$/, "").replace(/\.$/, ".");
    const exp = Number(e);
    return `${mant.includes(".") ? mant : mant + "."}e${exp < 0 ? "-" : "+"}${String(Math.abs(exp)).padStart(3, "0")}`;
  }
  // 16 significant digits, trimmed
  let s = Number(n.toPrecision(16)).toString();
  if (s.includes("e")) s = n.toFixed(Math.max(0, 16 - Math.floor(Math.log10(abs)) - 1));
  return s;
}

/** What the display shows */
export function display(c: Calc): string {
  if (c.error) return c.error;
  return c.entry.includes(".") || c.entry.includes("e") ? c.entry : `${c.entry}.`;
}

const value = (c: Calc) => Number(c.entry);

function apply(a: number, op: Op, b: number): number | string {
  switch (op) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "*":
      return a * b;
    case "/":
      return b === 0 ? "Cannot divide by zero." : a / b;
  }
}

const result = (c: Calc, r: number | string, extra: Partial<Calc> = {}): Calc =>
  typeof r === "string"
    ? { ...c, ...extra, error: r, acc: null, op: null, fresh: true, last: null }
    : { ...c, ...extra, entry: format(r), fresh: true };

export type Key =
  | { k: "digit"; d: string }
  | { k: "dot" }
  | { k: "op"; op: Op }
  | { k: "eq" }
  | { k: "sqrt" }
  | { k: "pct" }
  | { k: "inv" }
  | { k: "neg" }
  | { k: "back" }
  | { k: "ce" }
  | { k: "c" }
  | { k: "mc" }
  | { k: "mr" }
  | { k: "ms" }
  | { k: "mplus" }
  | { k: "paste"; text: string };

export function press(c: Calc, key: Key): Calc {
  // after an error only C / CE (and memory recall / new digits) do anything
  if (c.error) {
    if (key.k === "c") return { ...initial, memory: c.memory };
    if (key.k === "ce" || key.k === "digit" || key.k === "dot" || key.k === "mr")
      return press({ ...initial, memory: c.memory }, key.k === "ce" ? { k: "c" } : key);
    return c;
  }
  switch (key.k) {
    case "digit": {
      if (c.fresh) return { ...c, entry: key.d, fresh: false };
      const digits = c.entry.replace(/[-.]/g, "").length;
      if (digits >= MAX_DIGITS) return c;
      return { ...c, entry: c.entry === "0" ? key.d : c.entry === "-0" ? `-${key.d}` : c.entry + key.d };
    }
    case "dot":
      if (c.fresh) return { ...c, entry: "0.", fresh: false };
      return c.entry.includes(".") ? c : { ...c, entry: `${c.entry}.` };
    case "op": {
      if (c.op !== null && c.acc !== null && !c.fresh) {
        const r = apply(c.acc, c.op, value(c));
        if (typeof r === "string") return result(c, r);
        return { ...result(c, r), acc: r, op: key.op };
      }
      return { ...c, acc: c.op !== null && c.fresh && c.acc !== null ? c.acc : value(c), op: key.op, fresh: true };
    }
    case "eq": {
      if (c.op !== null && c.acc !== null) {
        const arg = value(c);
        return result(c, apply(c.acc, c.op, arg), { acc: null, op: null, last: { op: c.op, arg } });
      }
      if (c.last) return result(c, apply(value(c), c.last.op, c.last.arg));
      return { ...c, fresh: true };
    }
    case "sqrt":
      return value(c) < 0 ? result(c, "Invalid input for function.") : result(c, Math.sqrt(value(c)));
    case "inv":
      return value(c) === 0 ? result(c, "Cannot divide by zero.") : result(c, 1 / value(c));
    case "pct":
      return result(c, ((c.acc ?? 0) * value(c)) / 100);
    case "neg": {
      if (c.entry === "0") return c;
      const entry = c.entry.startsWith("-") ? c.entry.slice(1) : `-${c.entry}`;
      // negating a result keeps it a result (typing replaces it), like Calc
      return { ...c, entry };
    }
    case "back": {
      if (c.fresh) return c;
      const entry = c.entry.slice(0, -1);
      return { ...c, entry: entry === "" || entry === "-" ? "0" : entry };
    }
    case "ce":
      return { ...c, entry: "0", fresh: true };
    case "c":
      return { ...initial, memory: c.memory };
    case "mc":
      return { ...c, memory: 0 };
    case "mr":
      return { ...c, entry: format(c.memory), fresh: true };
    case "ms":
      return { ...c, memory: value(c), fresh: true };
    case "mplus":
      return { ...c, memory: c.memory + value(c), fresh: true };
    case "paste": {
      // Calc's paste types the clipboard as keystrokes
      let s = c;
      for (const ch of key.text) {
        const k = keyFor(ch);
        if (k) s = press(s, k);
      }
      return s;
    }
  }
}

/** Keyboard mapping (Calc's own shortcuts) */
export function keyFor(ch: string, e?: { ctrlKey?: boolean; metaKey?: boolean }): Key | null {
  const mod = e?.ctrlKey || e?.metaKey;
  if (mod) {
    switch (ch.toLowerCase()) {
      case "l":
        return { k: "mc" };
      case "r":
        return { k: "mr" };
      case "m":
        return { k: "ms" };
      case "p":
        return { k: "mplus" };
    }
    return null;
  }
  if (/^[0-9]$/.test(ch)) return { k: "digit", d: ch };
  switch (ch) {
    case ".":
    case ",":
      return { k: "dot" };
    case "+":
    case "-":
    case "*":
    case "/":
      return { k: "op", op: ch };
    case "=":
    case "Enter":
      return { k: "eq" };
    case "@":
      return { k: "sqrt" };
    case "%":
      return { k: "pct" };
    case "r":
      return { k: "inv" };
    case "F9":
      return { k: "neg" };
    case "Backspace":
      return { k: "back" };
    case "Delete":
      return { k: "ce" };
    case "Escape":
      return { k: "c" };
  }
  return null;
}
