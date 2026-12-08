// ANSI SGR colours (what artisan and VarDumper print) → styled runs of text.
export type Run = { text: string; color?: string; bg?: string; bold?: boolean; dim?: boolean; italic?: boolean; underline?: boolean };

// colours tuned for the console's dark background
const BASIC = ["#3a2a55", "#ff6b8b", "#7ee2a8", "#ffd36b", "#8fb4ff", "#ff7ae0", "#7ef9ff", "#ece4f5"];
const BRIGHT = ["#9583ad", "#ff8fa3", "#a8f5c8", "#ffe29a", "#b3ccff", "#ffa6ec", "#b5fcff", "#ffffff"];

function xterm256(n: number): string {
  if (n < 8) return BASIC[n];
  if (n < 16) return BRIGHT[n - 8];
  if (n >= 232) {
    const v = 8 + (n - 232) * 10;
    return `rgb(${v},${v},${v})`;
  }
  const i = n - 16;
  const c = (x: number) => (x ? 55 + x * 40 : 0);
  return `rgb(${c(Math.floor(i / 36))},${c(Math.floor(i / 6) % 6)},${c(i % 6)})`;
}

export function parseAnsi(input: string): Run[] {
  const runs: Run[] = [];
  let cur: Omit<Run, "text"> = {};
  const re = /\x1b\[([0-9;]*)([A-Za-z])|\x1b\][^\x07]*\x07|\r(?!\n)/g;
  let last = 0;
  const push = (text: string) => {
    if (!text) return;
    const prev = runs[runs.length - 1];
    if (prev && prev.color === cur.color && prev.bg === cur.bg && prev.bold === cur.bold && prev.dim === cur.dim && prev.italic === cur.italic && prev.underline === cur.underline)
      prev.text += text;
    else runs.push({ text, ...cur });
  };
  for (let m; (m = re.exec(input)); ) {
    push(input.slice(last, m.index));
    last = re.lastIndex;
    if (m[2] !== "m") continue; // cursor movement etc.: ignore
    const codes = (m[1] || "0").split(";").map(Number);
    for (let i = 0; i < codes.length; i++) {
      const c = codes[i];
      if (c === 0) cur = {};
      else if (c === 1) cur = { ...cur, bold: true };
      else if (c === 2) cur = { ...cur, dim: true };
      else if (c === 3) cur = { ...cur, italic: true };
      else if (c === 4) cur = { ...cur, underline: true };
      else if (c === 22) cur = { ...cur, bold: false, dim: false };
      else if (c === 23) cur = { ...cur, italic: false };
      else if (c === 24) cur = { ...cur, underline: false };
      else if (c >= 30 && c <= 37) cur = { ...cur, color: BASIC[c - 30] };
      else if (c >= 90 && c <= 97) cur = { ...cur, color: BRIGHT[c - 90] };
      else if (c === 39) cur = { ...cur, color: undefined };
      else if (c >= 40 && c <= 47) cur = { ...cur, bg: BASIC[c - 40] };
      else if (c >= 100 && c <= 107) cur = { ...cur, bg: BRIGHT[c - 100] };
      else if (c === 49) cur = { ...cur, bg: undefined };
      else if ((c === 38 || c === 48) && codes[i + 1] === 5) {
        const col = xterm256(codes[i + 2] ?? 0);
        cur = c === 38 ? { ...cur, color: col } : { ...cur, bg: col };
        i += 2;
      } else if ((c === 38 || c === 48) && codes[i + 1] === 2) {
        const col = `rgb(${codes[i + 2] ?? 0},${codes[i + 3] ?? 0},${codes[i + 4] ?? 0})`;
        cur = c === 38 ? { ...cur, color: col } : { ...cur, bg: col };
        i += 4;
      }
    }
  }
  push(input.slice(last));
  return runs;
}
