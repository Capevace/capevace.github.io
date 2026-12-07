// 16×16 pixel-art chess pieces, drawn once per piece into a cached SVG data
// URI (same approach as components/os/pix.tsx). k = outline, F = fill,
// S = shade, y = accent; each side gets its own palette.
import type { Color, PieceSymbol } from "chess.js";

const B = "................";
const ART: Record<PieceSymbol, string[]> = {
  p: [
    B, B, B,
    "......kkkk......",
    ".....kFFFSk.....",
    ".....kFFFSk.....",
    "......kFSk......",
    ".....kkFSkk.....",
    "......kFSk......",
    "......kFSk......",
    ".....kFFFSk.....",
    "....kFFFFFSk....",
    "...kFFFFFFFSk...",
    "...kkkkkkkkkk...",
    B, B,
  ],
  r: [
    B, B,
    "...kk.kkkk.kk...",
    "...kFkkFFkkSk...",
    "...kFFFFFFFSk...",
    "....kkkkkkkk....",
    "....kFFFFFSk....",
    "....kFFFFFSk....",
    "....kFFFFFSk....",
    "....kFFFFFSk....",
    "....kkkkkkkk....",
    "...kFFFFFFFSk...",
    "..kFFFFFFFFFSk..",
    "..kkkkkkkkkkkk..",
    B, B,
  ],
  n: [
    B, B,
    "......kk.k......",
    ".....kFFkFk.....",
    "....kFFFFFSk....",
    "...kFkFFFFFSk...",
    "..kFFFFFFFFSk...",
    "..kFFFkkFFFSk...",
    "...kkk.kFFFSk...",
    "......kFFFSk....",
    ".....kFFFFSk....",
    ".....kFFFFSk....",
    "....kFFFFFFSk...",
    "...kFFFFFFFFSk..",
    "...kkkkkkkkkkk..",
    B,
  ],
  b: [
    B,
    ".......kk.......",
    "......kFSk......",
    ".....kFFkSk.....",
    ".....kFkFSk.....",
    ".....kFFFSk.....",
    "......kFSk......",
    ".....kkyykk.....",
    "......kFSk......",
    "......kFSk......",
    ".....kFFFSk.....",
    "....kFFFFFSk....",
    "...kFFFFFFFSk...",
    "...kkkkkkkkkk...",
    B, B,
  ],
  q: [
    B,
    "..k....kk....k..",
    ".kyk..kyyk..kyk.",
    "..k...kFSk...k..",
    "..kk..kFSk..kk..",
    "..kFk.kFSk.kSk..",
    "..kFFkFFFSkFSk..",
    "..kFFFFFFFFFSk..",
    "...kFFFFFFFSk...",
    "...kkyyyyyykk...",
    "....kFFFFFSk....",
    "....kFFFFFSk....",
    "...kFFFFFFFSk...",
    "..kFFFFFFFFFSk..",
    "..kkkkkkkkkkkk..",
    B,
  ],
  k: [
    ".......kk.......",
    ".....kkyykk.....",
    ".....kyyyyk.....",
    ".....kkyykk.....",
    "..kkkk.kk.kkkk..",
    ".kFFFFkFSkFFFSk.",
    ".kFFFFFFFFFFFSk.",
    ".kFFFFFFFFFFFSk.",
    "..kFFFFFFFFFSk..",
    "...kFFFFFFFSk...",
    "...kkyyyyyykk...",
    "....kFFFFFSk....",
    "...kFFFFFFFSk...",
    "..kFFFFFFFFFSk..",
    "..kkkkkkkkkkkk..",
    B,
  ],
};

const PALETTE: Record<Color, Record<string, string>> = {
  w: { k: "#1e1433", F: "#fffaf3", S: "#d8cde4", y: "#ffb02e" },
  b: { k: "#0d0818", F: "#5b2f8f", S: "#2b1055", y: "#ff7ae0" },
};

const CACHE = new Map<string, string>();

export function pieceUri(color: Color, type: PieceSymbol) {
  const key = color + type;
  let uri = CACHE.get(key);
  if (uri) return uri;
  const pal = PALETTE[color];
  const byColor = new Map<string, string>();
  ART[type].forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let w = 1;
      while (row[x + w] === ch) w++;
      const c = pal[ch];
      if (c) byColor.set(c, (byColor.get(c) ?? "") + `M${x} ${y}h${w}v1h-${w}z`);
      x += w;
    }
  });
  const paths = [...byColor].map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${paths}</svg>`;
  uri = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  CACHE.set(key, uri);
  return uri;
}

