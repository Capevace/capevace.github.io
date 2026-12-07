import React from "react";

// On the MateffyOS pages (/about, /projects, /research, /contact) the site navigation becomes a row
// of desktop icons in the top right corner: same items as the text nav.

const px = (rows: string[], palette: Record<string, string>) => {
  const rects: React.ReactNode[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      let w = 1;
      while (row[x + w] === c) w++;
      if (c !== ".") rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={w} height={1} fill={palette[c]} />);
      x += w;
    }
  });
  return rects;
};

const PAL = {
  k: "#1e1433", w: "#ffffff", l: "#e9e3f2", g: "#b9add0", p: "#9d4edd", m: "#d4418e",
  y: "#ffd36b", o: "#ffb02e", d: "#c97a12", b: "#447fd8", c: "#97c0f0", n: "#3a952c", s: "#fffaaa",
};

/** 16×16 pixel icons */
const ICONS: Record<string, string[]> = {
  // about: a person card / id
  about: [
    "................",
    ".kkkkkkkkkkkkkk.",
    ".kllllllllllllk.",
    ".klmmmlllgggglk.",
    ".klmyymllllllk..",
    ".klmyymlgggglk..",
    ".klmmmmllllllk..",
    ".klpmmplgggglk..",
    ".klppppllllllk..",
    ".kllllllllllllk.",
    ".klgggggggggglk.",
    ".kllllllllllllk.",
    ".klgggggglllllk.",
    ".kllllllllllllk.",
    ".kkkkkkkkkkkkkk.",
    "................",
  ].map((r) => r.padEnd(16, ".")),
  // projects: a folder
  projects: [
    "................",
    "................",
    ".kkkkkk.........",
    "kyyyyyyk........",
    "kyyyyyyykkkkkkk.",
    "kooooooooooooook",
    "kyyyyyyyyyyyyyyk",
    "kooooooooooooook",
    "kooooooooooooook",
    "kooooooooooooook",
    "kooooooooooooook",
    "kooooooooooooook",
    "kddddddddddddddk",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
  ],
  // research: a globe
  research: [
    "................",
    ".....kkkkkk.....",
    "...kkbcbbcbkk...",
    "..kbbcnnbbcbbk..",
    ".kbbcnnnnbcbbbk.",
    ".kbcnnnnbbcnnbk.",
    "kbbcbnnbbbcnnnbk",
    "kccccccccccccccc".slice(0, 15) + "k",
    "kbbcbbbbnncbnbbk",
    "kbbcbbbnnncbbbbk",
    ".kbcbbbnnncbbbk.",
    ".kbbcbbbnbcbbbk.",
    "..kbbcbbbcbbbk..",
    "...kkbcbbcbkk...",
    ".....kkkkkk.....",
    "................",
  ],
  // contact: an envelope
  contact: [
    "................",
    "................",
    "................",
    "kkkkkkkkkkkkkkkk",
    "kwkllllllllllkwk",
    "kllkllllllllkllk",
    "klllkllllllklllk",
    "kllllkllllkllllk",
    "klllllkmmklllllk",
    "kllllllkkllllllk",
    "kllllllllllllllk",
    "kllllllllllllllk",
    "kggggggggggggggk",
    "kkkkkkkkkkkkkkkk",
    "................",
    "................",
  ],
};

const Icon: React.FC<{ name: keyof typeof ICONS }> = ({ name }) => (
  <svg viewBox="0 0 16 16" width={32} height={32} shapeRendering="crispEdges" aria-hidden className="nav-icon-img">
    {px(ICONS[name], PAL)}
  </svg>
);

const SoundIcon: React.FC<{ muted: boolean }> = ({ muted }) => (
  <svg viewBox="0 0 16 16" width={32} height={32} shapeRendering="crispEdges" aria-hidden className="nav-icon-img">
    {px(
      [
        "................",
        "................",
        "......kk........",
        ".....klk........",
        "....kllk........",
        "kkkkkllk........",
        "klllllllk.......",
        "klllllllk.......",
        "klllllllk.......",
        "kggggggg k......".replace(" ", "."),
        "kkkkkggk........",
        "....kggk........",
        ".....kgk........",
        "......kk........",
        "................",
        "................",
      ],
      PAL,
    )}
    {muted ? (
      <path d="M10 6h1v1h1v1h1V7h1V6h1v1h-1v1h-1v1h1v1h1v1h-1v-1h-1V9h-1v1h-1v1h-1v-1h1V9h1V8h-1V7h-1z" fill="#f0486c" />
    ) : (
      <path d="M10 6h1v4h-1zM12 4h1v1h1v6h-1v1h-1v-1h1V5h-1z" fill="#1e1433" />
    )}
  </svg>
);

export const NavIcons: React.FC<{
  onAbout: (e: React.MouseEvent) => void;
  onProjects: (e: React.MouseEvent) => void;
  onContact: (e: React.MouseEvent) => void;
  onResearch: (e: React.MouseEvent) => void;
  isMuted: boolean;
  onToggleSound: () => void;
}> = ({ onAbout, onProjects, onContact, onResearch, isMuted, onToggleSound }) => {
  const items: { label: string; icon: keyof typeof ICONS; href: string; onClick?: (e: React.MouseEvent) => void }[] = [
    { label: "About", icon: "about", href: "/about", onClick: onAbout },
    { label: "Projects", icon: "projects", href: "/projects", onClick: onProjects },
    { label: "Research", icon: "research", href: "/research", onClick: onResearch },
    { label: "Contact", icon: "contact", href: "/contact", onClick: onContact },
  ];
  return (
    // Static on purpose: the nav is the same on every page and never
    // re-enters, so nothing in the corner moves during page transitions.
    <nav aria-label="Site" className="nav-icons absolute top-0 right-0 z-30 px-4 pt-6 md:px-10 md:pt-9">
      <ul className="flex items-start gap-1 md:gap-3">
        {items.map((it) => (
          <li key={it.label}>
            <a href={it.href} onClick={it.onClick} className="nav-icon">
              <Icon name={it.icon} />
              <span className="nav-icon-label">{it.label}</span>
            </a>
          </li>
        ))}
        <li>
          <button type="button" onClick={onToggleSound} className="nav-icon" aria-label={isMuted ? "Unmute audio" : "Mute audio"}>
            <SoundIcon muted={isMuted} />
            <span className="nav-icon-label">{isMuted ? "Sound off" : "Sound on"}</span>
          </button>
        </li>
      </ul>
    </nav>
  );
};
