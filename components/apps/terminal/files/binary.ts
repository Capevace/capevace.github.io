// Fake executables: "MZ", CP437-looking noise and a few readable strings, so
// TYPE CLIPPO.COM (DOS) or `strings CLIPPO.COM` (WSL) shows a hidden message.

const NOISE =
  "☺☻♥♦♣♠•◘○◙♂♀♪♫☼►◄↕‼¶§▬↨↑↓→←∟↔▲▼ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■";
const GLYPHS = Array.from(NOISE);

/** Deterministic noise so the same file always looks the same. */
function noise(seed: number, n: number): string {
  let x = seed || 1;
  let out = "";
  for (let i = 0; i < n; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    const r = (x >>> 0) % 100;
    out += r < 6 ? " " : r < 8 ? "\n" : GLYPHS[(x >>> 8) % GLYPHS.length];
  }
  return out;
}

/** Builds a binary-looking file with `strings` hidden between chunks of noise. */
export function fakeBinary(seed: number, strings: string[], noisePerChunk = 90): string {
  let out = "MZ" + noise(seed, 40) + "This program cannot be run in DOS mode.$" + noise(seed + 1, noisePerChunk);
  strings.forEach((s, i) => {
    out += " " + s + " " + noise(seed + i + 2, noisePerChunk);
  });
  return out + "\n";
}
