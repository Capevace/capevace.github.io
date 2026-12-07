// Loop protection for code typed live: inserts a call to __lg$(line) into
// every `for` and `while` loop of compiled (plain JS) code, so the preview
// harness can stop a loop that never yields instead of freezing the tab.
//
//   while (cond) …          → while (__lg$(L) && (cond)) …   (do…while too)
//   for (…) { …             → for (…) {__lg$(L); …
//
// A small scanner that skips strings, template literals, comments and regex
// literals; it never adds characters that change line numbers.

const ID = /[A-Za-z0-9_$]/;
const REGEX_AFTER_WORD = new Set(["return", "typeof", "case", "do", "else", "in", "of", "new", "delete", "void", "throw", "instanceof", "yield", "await"]);

type Insert = { at: number; text: string };

export function guardLoops(code: string): string {
  const inserts: Insert[] = [];
  const n = code.length;
  let i = 0;
  let line = 1;
  // what came last, to tell a regex literal from a division
  let prevKind: "word" | "value" | "punct" = "punct";
  let prevWord = "";
  // template literal nesting: brace depth at which each `${` started
  const tplStack: number[] = [];
  let braceDepth = 0;
  let parenDepth = 0;
  // pending loops waiting for their header `(`, and open loop headers
  let pending: { kind: "for" | "while"; line: number } | null = null;
  const headers: { kind: "for" | "while"; line: number; depth: number; open: number }[] = [];

  const skipSpace = (from: number) => {
    let j = from;
    for (;;) {
      while (j < n && /\s/.test(code[j])) j++;
      if (code.startsWith("//", j)) {
        while (j < n && code[j] !== "\n") j++;
      } else if (code.startsWith("/*", j)) {
        const e = code.indexOf("*/", j + 2);
        j = e < 0 ? n : e + 2;
      } else return j;
    }
  };

  const readString = (q: string) => {
    i++;
    while (i < n && code[i] !== q) {
      if (code[i] === "\\") i++;
      else if (code[i] === "\n") line++;
      i++;
    }
    i++;
  };

  // scans template text up to the closing backtick or a `${`
  const readTemplate = () => {
    while (i < n) {
      const c = code[i];
      if (c === "\\") {
        i += 2;
        continue;
      }
      if (c === "\n") line++;
      if (c === "`") {
        i++;
        return;
      }
      if (c === "$" && code[i + 1] === "{") {
        i += 2;
        tplStack.push(braceDepth);
        braceDepth++;
        return;
      }
      i++;
    }
  };

  while (i < n) {
    const c = code[i];
    if (c === "\n") {
      line++;
      i++;
      continue;
    }
    if (c === " " || c === "\t" || c === "\r") {
      i++;
      continue;
    }
    if (c === "/" && code[i + 1] === "/") {
      while (i < n && code[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && code[i + 1] === "*") {
      const e = code.indexOf("*/", i + 2);
      const end = e < 0 ? n : e + 2;
      for (let k = i; k < end; k++) if (code[k] === "\n") line++;
      i = end;
      continue;
    }
    if (c === '"' || c === "'") {
      readString(c);
      prevKind = "value";
      continue;
    }
    if (c === "`") {
      i++;
      readTemplate();
      prevKind = "value";
      continue;
    }
    if (c === "/") {
      const isRegex = prevKind === "punct" || (prevKind === "word" && REGEX_AFTER_WORD.has(prevWord));
      if (isRegex) {
        i++;
        let cls = false;
        while (i < n && code[i] !== "\n") {
          const d = code[i];
          if (d === "\\") i++;
          else if (d === "[") cls = true;
          else if (d === "]") cls = false;
          else if (d === "/" && !cls) break;
          i++;
        }
        i++;
        while (i < n && ID.test(code[i])) i++;
        prevKind = "value";
        continue;
      }
      i++;
      prevKind = "punct";
      continue;
    }
    if (ID.test(c)) {
      const start = i;
      while (i < n && ID.test(code[i])) i++;
      const word = code.slice(start, i);
      const afterDot = start > 0 && code[skipBack(code, start - 1)] === "." && code[skipBack(code, start - 1) - 1] !== ".";
      if ((word === "for" || word === "while") && !afterDot) pending = { kind: word, line };
      else if (pending && !(pending.kind === "for" && word === "await")) pending = null;
      if (/^[0-9]/.test(word)) prevKind = "value";
      else {
        prevKind = REGEX_AFTER_WORD.has(word) ? "word" : "value";
        prevWord = word;
      }
      if (word === "for" || word === "while" || word === "if") prevKind = "word";
      continue;
    }
    // punctuation
    if (c === "(") {
      if (pending) {
        headers.push({ ...pending, depth: parenDepth, open: i });
        pending = null;
      }
      parenDepth++;
    } else if (c === ")") {
      parenDepth--;
      const h = headers[headers.length - 1];
      if (h && h.depth === parenDepth) {
        headers.pop();
        if (h.kind === "while") {
          if (skipSpace(h.open + 1) < i) {
            inserts.push({ at: h.open + 1, text: `__lg$(${h.line}) && (` });
            inserts.push({ at: i, text: ")" });
          }
        } else {
          const body = skipSpace(i + 1);
          if (code[body] === "{") inserts.push({ at: body + 1, text: `__lg$(${h.line});` });
        }
      }
      i++;
      prevKind = "value";
      continue;
    } else if (c === "{") {
      braceDepth++;
    } else if (c === "}") {
      braceDepth--;
      if (tplStack.length && tplStack[tplStack.length - 1] === braceDepth) {
        tplStack.pop();
        i++;
        readTemplate();
        prevKind = "value";
        continue;
      }
    } else if (c === "]") {
      i++;
      prevKind = "value";
      continue;
    }
    if (pending) pending = null;
    i++;
    prevKind = "punct";
  }

  if (!inserts.length) return code;
  inserts.sort((a, b) => a.at - b.at);
  let out = "";
  let last = 0;
  for (const ins of inserts) {
    out += code.slice(last, ins.at) + ins.text;
    last = ins.at;
  }
  return out + code.slice(last);
}

function skipBack(code: string, from: number) {
  let j = from;
  while (j > 0 && /\s/.test(code[j])) j--;
  return j;
}
