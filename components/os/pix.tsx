// MateffyOS pixel icons, shared by the desktop shell and both OS pages.
// Each icon is a 16×16 (or smaller) character grid; it is turned into one
// cached SVG data URI and shown as an <img>, so a page full of icons stays
// cheap to mount (no per-pixel DOM nodes).
import React from "react";

const PIX_COLORS: Record<string, string> = {
  k: "#1e1433",
  w: "#fffaf3",
  y: "#ffd36e",
  o: "#ff9e6d",
  r: "#f0486c",
  m: "#c2267a",
  p: "#ff7ae0",
  v: "#9d4edd",
  d: "#2b1055",
  b: "#4ee8f5",
  g: "#9583ad",
  l: "#d8cde4",
  s: "#447fd8",
  G: "#55ad36",
  H: "#287a23",
};

const B = "................";
const ART = {
  folder: [
    "................",
    "................",
    "................",
    ".kkkkkk.........",
    "kyyyyyyk........",
    "kyyyyyyykkkkkkk.",
    "kywwwwwwwwwwwwyk",
    "kyyyyyyyyyyyyyyk",
    "kyyyyyyyyyyyyyyk",
    "kyyyyyyyyyyyyyyk",
    "kyyyyyyyyyyyyyyk",
    "kyyyyyyyyyyyyyyk",
    "kooooooooooooook",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
  ],
  folderOpen: [
    "................",
    "................",
    "................",
    ".kkkkkk.........",
    "kyyyyyyk........",
    "kyyyyyyykkkkkk..",
    "kyyyyyyyyyyyyyk.",
    "kyykkkkkkkkkkkkk",
    "kykwyyyyyyyyyyk.",
    "kkyyyyyyyyyyyk..",
    "kyyyyyyyyyyyyk..",
    "kooooooooooook..",
    ".kkkkkkkkkkkkk..",
    "................",
    "................",
    "................",
  ],
  doc: [
    "................",
    "...kkkkkkkk.....",
    "...kwwwwwwkk....",
    "...kwwwwwwkwk...",
    "...kwwwwwwkkkk..",
    "...kwwwwwwwwwk..",
    "...kwggggggwwk..",
    "...kwwwwwwwwwk..",
    "...kwggggggwwk..",
    "...kwwwwwwwwwk..",
    "...kwgggggwwwk..",
    "...kwwwwwwwwwk..",
    "...kwwwwwwwwwk..",
    "...kkkkkkkkkkk..",
    "................",
    "................",
  ],
  library: [
    "................",
    "................",
    "....kkkkkkkkk...",
    "...kpppyypppkk..",
    "..kpppyypppkvk..",
    ".kkkkkyykkkkvvk.",
    ".kvvvvyyvvvvkvk.",
    ".kvvvvyyvvvvkvk.",
    ".kvvvvvvvvvvkvk.",
    ".kvwwwwvvvvvkvk.",
    ".kvwwwwvvvvvkk..",
    ".kvvvvvvvvvvk...",
    ".kkkkkkkkkkkk...",
    "................",
    "................",
    "................",
  ],
  tool: [
    "................",
    ".......kk.......",
    "...kk.kook.kk...",
    "...kokkookkok...",
    "....kooyyook....",
    "..kkooykkyookk..",
    ".koooyk..kyoook.",
    ".koook....kooook",
    ".koook....kooook",
    ".koooyk..kyoook.",
    "..kkoooyyooookk.",
    "....koooooook...",
    "...kokkookkok...",
    "...kk.kook.kk...",
    ".......kk.......",
    "................",
  ],
  app: [
    "................",
    "................",
    ".kkkkkkkkkkkkkk.",
    ".kvvvvvvvvvvywk.",
    ".kkkkkkkkkkkkkk.",
    ".kwwwwwwwwwwwwk.",
    ".kwppppwwwwwwwk.",
    ".kwppppwgggggwk.",
    ".kwppppwwwwwwwk.",
    ".kwppppwgggwwwk.",
    ".kwwwwwwwwwwwwk.",
    ".kwggggggggwwwk.",
    ".kwwwwwwwwwwwwk.",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
  ],
  experiment: [
    "................",
    ".....kkkkkk.....",
    "......kwwk......",
    "......kwwk......",
    "......kwwk......",
    ".....kwwwwk.....",
    "....kwwwwwwk....",
    "...kwwwwwwwwk...",
    "..kppppppppppk..",
    "..kpwpppppbppk..",
    ".kppppppppppppk.",
    ".kpppbpppppwppk.",
    ".kppppppppppppk.",
    "..kkkkkkkkkkkk..",
    "................",
    "................",
  ],
  research: [
    "................",
    "................",
    "................",
    ".kkkkkk..kkkkkk.",
    "kwwwwwwkkwwwwwwk",
    "kwggggwkkwggggwk",
    "kwwwwwwkkwwwwwwk",
    "kwgggwwkkwggggwk",
    "kwwwwwwkkwwwwwwk",
    "kwggggwkkwgggwwk",
    "kwwwwwwkkwwwwwwk",
    "kvvvvvvkkvvvvvvk",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
    "................",
  ],
  plugin: [
    "................",
    "......kkk.......",
    ".....kbbbk......",
    ".....kbbbk......",
    "..kkkkbbbkkkkk..",
    "..kbbbbbbbbbbk..",
    "..kbwbbbbbbbbkk.",
    "..kbbbbbbbbbbbbk",
    "..kbbbbbbbbbbbbk",
    "..kbbbbbbbbbbkk.",
    "..kbbbbbbbbbbk..",
    "..kbbbbbbbbbbk..",
    "..kkkkkkkkkkkk..",
    "................",
    "................",
    "................",
  ],
  server: [
    "................",
    "....kkkkkkkk....",
    "....kllllllk....",
    "....klkkkklk....",
    "....kllllllk....",
    "....klkkkklk....",
    "....kllllllk....",
    "....kllllllk....",
    "....kllllllk....",
    "....klllllpk....",
    "....kllllllk....",
    "....kllllbyk....",
    "....kkkkkkkk....",
    "...kkkkkkkkkk...",
    "................",
    "................",
  ],
  sun: [
    "................",
    "................",
    ".....yyyyyy.....",
    "...yyyyyyyyyy...",
    "..yyyyyyyyyyyy..",
    "..oooooooooooo..",
    ".oooooooooooooo.",
    "................",
    ".rrrrrrrrrrrrrr.",
    "..rrrrrrrrrrrr..",
    "................",
    "...mmmmmmmmmm...",
    "................",
    ".....mmmmmm.....",
    "................",
    "................",
  ],
  search: [
    "................",
    "...kkkkk........",
    "..kwwwwwk.......",
    ".kwbbwwwwk......",
    ".kwbwwwwwk......",
    ".kwwwwwwwk......",
    ".kwwwwwwwk......",
    ".kwwwwwwwk......",
    "..kwwwwwk.......",
    "...kkkkkkk......",
    ".........kkk....",
    "..........kkk...",
    "...........kkk..",
    "............kk..",
    "................",
    "................",
  ],
  globe: [
    "................",
    "................",
    ".....kkkkkk.....",
    "...kkbbkbbbkk...",
    "..kbbbbkbbbbbk..",
    "..kkkkkkkkkkkk..",
    ".kbbbbbkbbbbbbk.",
    ".kbbbbbkbbbbbbk.",
    ".kkkkkkkkkkkkkk.",
    ".kbbbbbkbbbbbbk.",
    "..kbbbbkbbbbbk..",
    "..kkkkkkkkkkkk..",
    "...kkbbkbbbkk...",
    ".....kkkkkk.....",
    "................",
    "................",
  ],
  terminal: [
    "................",
    "................",
    ".kkkkkkkkkkkkkk.",
    ".kddddddddddddk.",
    ".kdpddddddddddk.",
    ".kddpdddddddddk.",
    ".kdpddyyyyddddk.",
    ".kddddddddddddk.",
    ".kddddddddddddk.",
    ".kddddddddddddk.",
    ".kkkkkkkkkkkkkk.",
    "......kllk......",
    "....kkkkkkkk....",
    "................",
    "................",
    "................",
  ],
  home: [
    "................",
    ".......kk.......",
    "......krrk......",
    ".....krrrrk.kk..",
    "....krrrrrrkkk..",
    "...krrrrrrrrkk..",
    "..krrrrrrrrrrk..",
    ".kkkkkkkkkkkkkk.",
    "..kwwwwwwwwwwk..",
    "..kwkkwwwkkkwk..",
    "..kwkbwwwkookk..",
    "..kwkkwwwkookk..",
    "..kwwwwwwkookk..",
    "..kkkkkkkkkkkk..",
    "................",
    "................",
  ],
  image: [B, B, ".kkkkkkkkkkkkkk.", ".kssssssssssssk.", ".kssssssssyyssk.", ".kswwsssssyyssk.", ".kwwwwssssssssk.", ".kssssssssssssk.", ".ksssssssGGGssk.", ".ksssGGGGGGGGGk.", ".kGGGGGGGGGGGGk.", ".kHHHHHHHHHHHHk.", ".kkkkkkkkkkkkkk.", B, B, B],
  computer: [B, ".kkkkkkkkkkkkkk.", ".kllllllllllllk.", ".klkkkkkkkkkklk.", ".klkvvvvvvvvklk.", ".klkvppvvvvvklk.", ".klkvvvyyovvklk.", ".klkvvvvvvvvklk.", ".klkkkkkkkkkklk.", ".kllllllllllgbk.", ".kkkkkkkkkkkkkk.", "......kllk......", "...kkkkkkkkkk...", "...kllllllllk...", "...kkkkkkkkkk...", B],
  mail: [B, B, B, ".kkkkkkkkkkkkkk.", ".kwkwwwwwwwwkwk.", ".kwwkwwwwwwkwwk.", ".kwwwkwwwwkwwwk.", ".kwwwwkppkwwwwk.", ".kwwwkwkkwkwwwk.", ".kwwkwwwwwwkwwk.", ".kwkwwwwwwwwkwk.", ".kkkkkkkkkkkkkk.", B, B, B, B],
  hourglass: [B, "...kkkkkkkkkk...", "....kwwwwwwk....", "....kyyyyyyk....", ".....kyyyyk.....", "......kyyk......", ".......kk.......", "......kwyk......", ".....kwwywk.....", "....kwwwyowk....", "....kyyyyyyk....", "...kkkkkkkkkk...", B, B, B, B],
  building: [B, "....kkkkkkkk....", "....kllllllk....", "....klbllblk....", "....kllllllk....", "....klbllblk....", "....kllllllk....", "....klbllblk....", "....kllllllk....", "....klbllblk....", "....kllllllk....", "....kllkkllk....", "....kllkoklk....", "..kkkkkkkkkkkk..", B, B],
  power: [B, ".....kkkkkk.....", "...kkrrrrrrkk...", "..krrrrwwrrrrk..", ".krrwrrwwrrwrrk.", ".krwrrrwwrrrwrk.", "krrwrrrwwrrrwrrk", "krrwrrrrrrrrwrrk", "krrwrrrrrrrrwrrk", ".krrwrrrrrrwrrk.", ".krrrwwwwwwrrrk.", "..krrrrrrrrrrk..", "...kkrrrrrrkk...", ".....kkkkkk.....", B, B],
  printer: [B, "....kkkkkkkk....", "....kwwwwwwk....", "....kwggggwk....", "....kwwwwwwk....", ".kkkkkkkkkkkkkk.", "kllllllllllllllk", "kllllllllllGGllk", "kggggggggggggggk", "kgkkkkkkkkkkkkgk", "kgkwwwwwwwwwwkgk", ".kkwggggggggwkk.", "...kwwwwwwwwk...", "...kwggggggwk...", "...kkkkkkkkkk...", B],
  notebook: [B, "...kkkkkkkkkkk..", "..kkvvvvvvvvvvk.", "...kvvvvvvvvvvk.", "..kkvwwwwwwwvvk.", "...kvwggggwwvvk.", "..kkvwwwwwwwvvk.", "...kvvvvvvvvvvk.", "..kkvvvvvvvvvvk.", "...kvvvvvvvvvvk.", "..kkvvvvvvvyyvk.", "...kvvvvvvvyyvk.", "..kkvvvvvvvvvvk.", "...kkkkkkkkkkkk.", B, B],
  book: [B, "..kkkkkkkkkkkk..", "..kmmmmmmmmmmkk.", "..kmmmmmmmmmmkyk", "..kmmwwwwwwmmkyk", "..kmmwggggwmmkk.", "..kmmwwwwwwmmkyk", "..kmmmmmmmmmmkyk", "..kmmmmmmmmmmkk.", "..kmmmmmmmmmmkbk", "..kmmmmmmmmmmkbk", "..kmmmmmmmmmmkk.", "..kwwwwwwwwwwk..", "..kkkkkkkkkkkk..", B, B],
  card: [B, B, "kkkkkkkkkkkkkkkk", "kwwwwwwwwwwwwwwk", "kwppppwwggggggwk", "kwpyypwwwwwwwwwk", "kwpyypwwgggggwwk", "kwppppwwwwwwwwwk", "kwvvvvwwggggwwwk", "kwwwwwwwwwwwwwwk", "kooooooooooooook", "kkkkkkkkkkkkkkkk", B, B, B, B],
  phone: [B, B, "..kkkkkkkkkkkk..", ".kwwwwwwwwwwwwk.", "kwwkkkkkkkkkkwwk", "kwk..kkkkkk..kwk", "kkk.kllllllk.kkk", "...kllkllkllk...", "..kllllllllllk..", "..klkllkllkllk..", "..kllllllllllk..", "..klkllkllkllk..", "..kllllllllllk..", "..kkkkkkkkkkkk..", B, B],
  // Clippo, the desktop assistant (components/assistant)
  clippo: ["................", "..kkkk..kkkk....", ".kvvvvkkvvvvk...", ".kwwdwkkwwdwk...", ".kwwwwkkwwwwk...", "..kkkk..kkkk....", "...klk...klk....", "...klk.kkklk....", "...klkkllklkwwwo", "...klkkl.klkkkkk", "...klkkl.klk....", "...klkkpkklk....", "...klkkpkklk....", "...kllkkkllk....", "....kllllllk....", ".....kkkkkk....."],
  // MateffyOS programs and games (components/apps)
  joystick: [B, B, B, ".......kk.......", "......krrk......", "......krrk......", ".......kk.......", ".......kk.......", ".......kk.......", "...kkkkkkkkkk...", "..kvvvvvvvvvvk..", ".kvvrvvvvvvvvvk.", ".kvvvvvvvvvyvvk.", ".kddddddddddddk.", "..kkkkkkkkkkkk..", B],
  snake: [B, B, "..........kkk...", ".........kGGGk..", ".........kGkGGkr", ".........kGGGGk.", "..kkkk....kGGk..", ".kGGGGk...kGGk..", "kGGkkGGk..kGGk..", "kGk..kGGkkGGk...", "kGk...kGGGGk....", "kGGk...kkkk.....", ".kGGk...........", "..kk............", B, B],
  knight: [B, ".....kkkk.......", "....kwwwwkk.....", "...kwwkwwwwk....", "..kwwwwwwwwwk...", ".kwwwwwwwwwwk...", ".kwwkkkwwwwwk...", "..kk..kwwwwk....", "......kwwwwk....", ".....kwwwwwwk...", ".....kwwwwwwk...", "....kkkkkkkkkk..", "....kwwwwwwwwk..", "...kkkkkkkkkkkk.", B, B],
  bricks: [B, B, "......kkkk......", "......kssk......", "......kssk......", "..kkkkkkkkkkkk..", "..krrkoykyykvk..".replace("y", "o"), "..kkkkkkkkkkkk..", "..kGGkGGkbbkbk..", "..kGGkGGkbbkbk..", "..kkkkkkkkkkkk..", "..kvvkvvkyykyk..", "..kvvkvvkyykyk..", "..kkkkkkkkkkkk..", B, B],
  pinball: [B, ".....kkkkkk.....", "...kkwwlllllkk..", "..kwwwllllllglk.", "..kwwlllllllggk.", ".kwllllllllllggk", ".klllllllllllggk", ".kllllllllllgggk", ".kllllllllllgggk", ".klllllllllgggk.", "..kllllllgggggk.", "..kgllllgggggk..", "...kkgggggggk...", ".....kkkkkk.....", B, B],
  dos: [B, "kkkkkkkkkkkkkkkk", "kvvvvvvvvvvvvwvk", "kkkkkkkkkkkkkkkk", "kddddddddddddddk", "kdwdwwwdwwdddddk", "kddddddddddddddk", "kdwwdwdyyyyddddk", "kddddddddddddddk", "kdwdddddddddddddk".slice(0, 15) + "k", "kddddddddddddddk", "kkkkkkkkkkkkkkkk", B, B, B, B],
  code: [B, "kkkkkkkkkkkkkkkk", "kvvvvvvvvvvvvwvk", "kkkkkkkkkkkkkkkk", "kwwwwwwwwwwwwwwk", "kwwwwkwwwwkwwwwk", "kwwwkwwwwwwkwwwk", "kwwkwwwwkwwwkwwk", "kwkwwwwwkwwwwkwk", "kwwkwwwkwwwwkwwk", "kwwwkwwkwwwkwwwk", "kwwwwkwwwwkwwwwk", "kwwwwwwwwwwwwwwk", "kkkkkkkkkkkkkkkk", B, B],
  // Task Manager: a little monitor with a green graph
  taskmgr: [B, ".kkkkkkkkkkkkkk.", ".kllllllllllllk.", ".klkkkkkkkkkklk.", ".klkkkkkkkkGklk.", ".klkGkkkkkGkklk.", ".klkGGkkkGGkklk.", ".klkGkGkGkkkklk.", ".klkkkkGkkkkklk.", ".kllllllllllgbk.", ".kkkkkkkkkkkkkk.", "......kllk......", "...kkkkkkkkkk...", "...kllllllllk...", "...kkkkkkkkkk...", B],
  calc: ["..kkkkkkkkkkkk..", "..kllllllllllk..", "..kkkkkkkkkkkk..", "..kkwwwwwwwwkk..", "..kkkkkkkkkkkk..", "..klllllllllgk..", "..klsklsklrklk..", "..klllllllllgk..", "..klsklsklrklk..", "..klllllllllgk..", "..klsklsklrklk..", "..klllllllllgk..", "..klsklsklrklk..", "..klllllllllgk..", "..kkkkkkkkkkkk..", B],
  winamp: [B, "....kkkkkkkk....", "..kkyyyyyyyykk..", ".kyyoooooooooyk.", ".kyowwooooowoyk.", "kyoowwoooowwoyk.", "kyooowwooowwooyk", "kyoooowwowwoooyk", "kyoooowwwwooooyk", "kyooooowwoooooyk", ".kyooooooooooyk.", ".kyyoooooooooyk.", "..kkyyyyyyyykk..", "....kkkkkkkk....", B, B],
  max: ["kkkkkkkk", "kkkkkkkk", "k......k", "k......k", "k......k", "k......k", "kkkkkkkk"],
  restore: ["..kkkkkk", "..kkkkkk", "..k....k", "kkkkkk.k", "kkkkkkkk", "k....k..", "kkkkkk.."],
  min: ["........", "........", "........", "........", "........", ".kkkkkk.", ".kkkkkk."],
  close: ["kk....kk", ".kk..kk.", "..kkkk..", "...kk...", "..kkkk..", ".kk..kk.", "kk....kk"],
} as const;

export type IconName = keyof typeof ART;

// Merge horizontal runs of the same colour into one rect each, once per icon
const RUNS = new Map<IconName, { x: number; y: number; w: number; c: string }[]>();
const runsOf = (name: IconName) => {
  let runs = RUNS.get(name);
  if (runs) return runs;
  const out: { x: number; y: number; w: number; c: string }[] = [];
  ART[name].forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let w = 1;
      while (row[x + w] === ch) w++;
      if (PIX_COLORS[ch]) out.push({ x, y, w, c: PIX_COLORS[ch] });
      x += w;
    }
  });
  RUNS.set(name, out);
  return out;
};

export const Pix: React.FC<{ name: IconName; size?: number; className?: string }> = ({ name, size = 16, className }) => {
  const art = ART[name];
  const w = art[0].length;
  const h = art.length;
  // One cached SVG data URI per icon instead of one <rect> per pixel run:
  // the explorer alone shows ~80 icons, and thousands of rect nodes made
  // mounting this page block the main thread.
  return (
    <img
      src={pixUri(name)}
      alt=""
      aria-hidden="true"
      width={(size * w) / 16}
      height={(size * h) / 16}
      draggable={false}
      className={`flex-none ${className ?? ""}`}
      style={{ imageRendering: "pixelated" }}
    />
  );
};

const PIX_CACHE = new Map<IconName, string>();
export function pixUri(name: IconName) {
  let uri = PIX_CACHE.get(name);
  if (uri) return uri;
  const art = ART[name];
  const byColor = new Map<string, string>();
  for (const r of runsOf(name)) byColor.set(r.c, (byColor.get(r.c) ?? "") + `M${r.x} ${r.y}h${r.w}v1h-${r.w}z`);
  const paths = [...byColor].map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${art[0].length} ${art.length}" shape-rendering="crispEdges">${paths}</svg>`;
  uri = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  PIX_CACHE.set(name, uri);
  return uri;
}

