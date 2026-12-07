// Clippo, the site's paperclip assistant, in ASCII.
const CLIP = [
  "  __    ",
  " /  \\   ",
  " |  |   ",
  " @  @   ",
  " |  |   ",
  " || |/  ",
  " || ||  ",
  " |\\_/|  ",
  " \\___/  ",
];

/** Clippo with a speech bubble holding `lines`. */
export function clippoArt(lines: string[]): string {
  const w = Math.max(...lines.map((l) => l.length));
  const bubble = [
    " ." + "-".repeat(w + 2) + ".",
    ...lines.map((l, i) => (i === 1 ? "<" : " ") + "| " + l.padEnd(w) + " |"),
    " '" + "-".repeat(w + 2) + "'",
  ];
  const rows = Math.max(CLIP.length, bubble.length);
  const out: string[] = [];
  for (let i = 0; i < rows; i++) out.push(((CLIP[i] ?? " ".repeat(8)) + (bubble[i] ?? "")).trimEnd());
  return out.join("\n") + "\n";
}
