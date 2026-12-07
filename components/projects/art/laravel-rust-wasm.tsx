import React, { useId } from "react";
import type { ArtProps } from "./kit";
import "./laravel-rust-wasm.css";

// "A server in a tab": a Win98 browser whose page holds the whole backend:
// the guestbook page asks the service worker, which hands the request to
// app.wasm (HTTP :8000, a little rack with Ferris on top) and its SQLite drum,
// persisted to IndexedDB. The network cable dangles unplugged outside the
// window and the "SERVERS 0" sticker says the rest. Drawn on the project's
// graph paper with its violet / yellow / pink blocks and hard shadows.

const INK = "#141414";
const CREAM = "#fbf3dd";
const VIOLET = "#b3a4ff";
const YELLOW = "#ffdd57";
const PINK = "#ff8fcf";
const RED = "#ff6b5b";
const RUST = "#e8622c";

/** Hard-shadowed block, the project site's signature card */
const Block: React.FC<{ x: number; y: number; w: number; h: number; fill: string; s?: number }> = ({
  x,
  y,
  w,
  h,
  fill,
  s = 3,
}) => (
  <>
    <rect x={x + s} y={y + s} width={w} height={h} fill={INK} />
    <rect x={x} y={y} width={w} height={h} fill={fill} stroke={INK} strokeWidth={1.2} />
  </>
);

/** Ferris, in pixels. Claws are separate so they can wave. */
const CRAB_BODY = ["..o.o..o.o..", "..oooooooo..", ".ooKooooKoo.", "oooooooooooo", ".o.o....o.o."];
const Ferris: React.FC<{ x: number; y: number; p?: number }> = ({ x, y, p = 1.25 }) => {
  const px: React.ReactNode[] = [];
  CRAB_BODY.forEach((row, r) =>
    [...row].forEach((c, i) => {
      if (c === ".") return;
      px.push(
        <rect
          key={`${r}-${i}`}
          x={x + i * p}
          y={y + (r + 2) * p}
          width={p + 0.05}
          height={p + 0.05}
          fill={c === "K" ? INK : RUST}
        />,
      );
    }),
  );
  const claw = (cx: number) => (
    <>
      <rect x={cx} y={y} width={p} height={p} fill={RUST} />
      <rect x={cx + 2 * p} y={y} width={p} height={p} fill={RUST} />
      <rect x={cx} y={y + p} width={3 * p} height={p} fill={RUST} />
    </>
  );
  return (
    <g>
      <g className="lw-claw">{claw(x - 2 * p)}</g>
      <g className="lw-claw lw-c2">{claw(x + 11 * p)}</g>
      {px}
    </g>
  );
};

const RackUnit: React.FC<{ y: number; b: string }> = ({ y, b }) => (
  <g>
    <rect x={171} y={y} width={50} height={9} fill="#2b2160" stroke={INK} strokeWidth={0.8} />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <rect key={i} x={190 + i * 4} y={y + 2.5} width={2.2} height={4} fill="#4c3fa0" />
    ))}
    <rect x={174} y={y + 3.4} width={2.4} height={2.4} fill="#4dff8a" className={`lw-blink ${b}`} />
    <rect
      x={179}
      y={y + 3.4}
      width={2.4}
      height={2.4}
      fill={RUST}
      className={`lw-blink ${b === "lw-b2" ? "lw-b3" : "lw-b2"}`}
    />
    <rect x={216} y={y + 2} width={2.6} height={5} fill="#8b7fd6" />
  </g>
);

const GuestRow: React.FC<{ y: number }> = ({ y }) => (
  <g>
    <rect x={37} y={y + 1.5} width={5} height={5} fill={VIOLET} stroke={INK} strokeWidth={0.6} />
    <rect x={45} y={y + 1.6} width={14} height={2} fill={INK} />
    <rect x={45} y={y + 4.6} width={37} height={1.6} fill="#9c9381" />
  </g>
);

export const LaravelRustWasmArt: React.FC<ArtProps> = ({ active, aspect }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const grid = `lw-grid-${uid}`;
  const clipList = `lw-cl-${uid}`;
  const clipLog = `lw-cg-${uid}`;
  const title = `lw-tb-${uid}`;
  const narrow = aspect < 1.9;
  // 2:1 shows everything; 16:9 is a centred crop that keeps the whole browser
  // and the dangling cable.
  const viewBox = narrow ? "21.33 0 341.33 192" : "0 0 384 192";

  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid slice"
      className={`lw-root ${active ? "lw-on" : ""} ${narrow ? "lw-narrow" : ""}`}
      role="img"
      aria-label="laravel-rust-wasm: a browser tab running the whole Laravel Rust backend, app.wasm HTTP server and SQLite, behind a service worker, with the network cable unplugged and zero servers."
    >
      <defs>
        <pattern id={grid} width={8} height={8} patternUnits="userSpaceOnUse">
          <path d="M8 0H0V8" fill="none" stroke="#e6d9b8" strokeWidth={0.6} />
        </pattern>
        <linearGradient id={title} x1="0" x2="1">
          <stop offset="0" stopColor="#000080" />
          <stop offset="1" stopColor="#1084d0" />
        </linearGradient>
        <clipPath id={clipList}>
          <rect x={34} y={57} width={56} height={58} />
        </clipPath>
        <clipPath id={clipLog}>
          <rect x={34} y={136} width={116} height={27} />
        </clipPath>
      </defs>

      {/* desk: the project's graph paper */}
      <rect x={-10} y={-10} width={404} height={212} fill={CREAM} />
      <rect x={-10} y={-10} width={404} height={212} fill={`url(#${grid})`} />

      {/* ---------- outside the browser: no server, cable unplugged ---------- */}
      <g transform="rotate(-6 330 28)">
        <rect x={312} y={17} width={38} height={28} fill={INK} />
        <rect x={309} y={14} width={38} height={28} fill={RED} stroke={INK} strokeWidth={1.2} />
        <text x={328} y={23} fontSize={5.6} fontWeight={700} textAnchor="middle" fill={INK}>
          SERVERS
        </text>
        <text x={328} y={38.5} fontSize={14} fontWeight={800} textAnchor="middle" fill={INK}>
          0
        </text>
      </g>

      {/* the empty wall jack */}
      <g>
        <rect x={322} y={153} width={28} height={28} fill={INK} />
        <rect x={319} y={150} width={28} height={28} fill="#eee6cf" stroke={INK} strokeWidth={1.2} />
        <rect x={326} y={158} width={14} height={11} fill="#2a2a2a" />
        <rect x={330} y={168} width={6} height={3} fill="#2a2a2a" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={328 + i * 2} y={158.6} width={0.9} height={3} fill="#c9a43a" />
        ))}
        <text x={333} y={176.6} fontSize={4.6} textAnchor="middle" fill={INK} className="lw-fine">
          LAN
        </text>
      </g>

      {/* the cable, hanging from above, swinging free */}
      <g className="lw-cable">
        <path d="M354 -6 C 356 40, 349 80, 353 109" fill="none" stroke={INK} strokeWidth={4.4} />
        <path d="M354 -6 C 356 40, 349 80, 353 109" fill="none" stroke="#3b7be0" strokeWidth={2.6} />
        <rect x={349.5} y={106} width={7} height={6} fill="#3b7be0" stroke={INK} strokeWidth={0.9} />
        <rect x={347} y={112} width={12} height={14} fill="#dfe9f3" fillOpacity={0.92} stroke={INK} strokeWidth={1} />
        <rect x={350} y={112} width={6} height={4.5} fill="#bcd0e6" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={348.6 + i * 1.7} y={122} width={0.9} height={3.2} fill="#d6a93a" />
        ))}
        <text x={344} y={123} fontSize={5} textAnchor="end" fill={INK} className="lw-fine" transform="rotate(-8 344 123)">
          unplugged
        </text>
      </g>

      {/* ---------- the Win98 browser ---------- */}
      <rect x={25} y={9} width={284} height={180} fill={INK} />
      <rect x={22} y={6} width={284} height={180} fill="#c0c0c0" />
      <path d="M22 186V6H306" fill="none" stroke="#ffffff" strokeWidth={1.2} />
      <path d="M22.6 185.4H305.4V6.6" fill="none" stroke="#404040" strokeWidth={1.2} />
      <path d="M24 184H304V8" fill="none" stroke="#808080" strokeWidth={1} />

      {/* title bar */}
      <rect x={25} y={9} width={278} height={12} fill={`url(#${title})`} />
      <rect x={27.5} y={11} width={8} height={8} fill="#654ff0" stroke="#fff" strokeWidth={0.6} />
      <text x={28.6} y={17.4} fontSize={4.6} fontWeight={800} fill="#fff">
        WA
      </text>
      <text x={39} y={17.8} fontSize={7} fontWeight={700} fill="#fff" className="lw-sans">
        Guestbook - your-site.com/demo/
      </text>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={273 + i * 10} y={11} width={9} height={8} fill="#c0c0c0" stroke="#404040" strokeWidth={0.6} />
          <path d={`M${273.4 + i * 10} 18.6V11.4H${281.6 + i * 10}`} fill="none" stroke="#fff" strokeWidth={0.6} />
        </g>
      ))}
      <path d="M275.5 17.2h4" stroke={INK} strokeWidth={1.2} />
      <rect x={285.6} y={13} width={4.8} height={4} fill="none" stroke={INK} strokeWidth={0.9} />
      <path d="M295.6 13l4 4M299.6 13l-4 4" stroke={INK} strokeWidth={1.1} />

      {/* address bar */}
      <text x={27} y={31.4} fontSize={5.6} fill={INK} className="lw-sans">
        Address
      </text>
      <rect x={50} y={24.5} width={250} height={9.5} fill="#fff" />
      <path d="M50 34V24.5H300" fill="none" stroke="#808080" strokeWidth={0.8} />
      <text x={53} y={31.4} fontSize={5.6} fill={INK}>
        http://your-site.com/demo/guestbook
      </text>
      <text x={297} y={31.4} fontSize={5.2} textAnchor="end" fill="#6a3fd0" fontWeight={700} className="lw-fine">
        app.wasm · once · 7 MB
      </text>

      {/* the page viewport */}
      <rect x={26} y={37} width={276} height={135} fill={CREAM} />
      <rect x={26} y={37} width={276} height={135} fill={`url(#${grid})`} />
      <path d="M26 172V37H302" fill="none" stroke="#808080" strokeWidth={1} />
      <path d="M26.5 172.5H302.5V37" fill="none" stroke="#fff" strokeWidth={1} />

      {/* status bar */}
      <rect x={25} y={174.5} width={200} height={9} fill="#c0c0c0" stroke="#808080" strokeWidth={0.7} />
      <rect x={228} y={174.5} width={75} height={9} fill="#c0c0c0" stroke="#808080" strokeWidth={0.7} />
      <circle cx={30} cy={179} r={1.9} fill="#1aa64a" />
      <text x={34.5} y={181.2} fontSize={5.6} fill={INK} className="lw-sans">
        Done - served from this tab
      </text>
      <text x={231} y={181.2} fontSize={5.6} fill={INK} className="lw-sans">
        network: 0 bytes
      </text>

      {/* lanes: request (top) and response (bottom) */}
      <g stroke={INK} strokeWidth={1.1} fill={INK}>
        <path d="M92 68H102M150 68H165" />
        <path d="M165 68l-4-2.6v5.2z M102 68l-4-2.6v5.2z" stroke="none" />
        <path d="M103 99H93M165 99H151" />
        <path d="M92 99l4-2.6v5.2z M150 99l4-2.6v5.2z" stroke="none" />
      </g>

      {/* your app's pages: the guestbook */}
      <Block x={33} y={45} w={58} h={72} fill="#fffaf0" />
      <rect x={33} y={45} width={58} height={10} fill={VIOLET} stroke={INK} strokeWidth={1.2} />
      <text x={37} y={52.4} fontSize={6.4} fontWeight={800} fill={INK} className="lw-sans">
        Guestbook
      </text>
      <g clipPath={`url(#${clipList})`}>
        <g className="lw-a lw-list">
          {[48, 57, 66, 75, 84, 93, 102, 111].map((y) => (
            <GuestRow key={y} y={y} />
          ))}
          <rect x={34} y={48} width={56} height={9} fill={YELLOW} className="lw-a lw-new" />
          <g className="lw-a lw-new">
            <GuestRow y={48} />
          </g>
        </g>
      </g>

      {/* service worker */}
      <Block x={102} y={45} w={48} h={72} fill={PINK} />
      <rect x={102} y={45} width={48} height={72} fill="#fff" className="lw-a lw-sw-flash" opacity={0} fillOpacity={0.45} />
      <text x={106} y={54} fontSize={6.4} fontWeight={800} fill={INK} className="lw-sans">
        Service
      </text>
      <text x={106} y={61.5} fontSize={6.4} fontWeight={800} fill={INK} className="lw-sans">
        worker
      </text>
      {/* a tiny railway switch: requests are routed in, never out */}
      <g stroke={INK} strokeWidth={1.1} fill="none">
        <path d="M107 84h10c4 0 6 -6 10 -6h6" />
        <path d="M117 84c4 0 6 6 10 6h6" strokeDasharray="1.6 1.6" opacity={0.5} />
      </g>
      <circle cx={117} cy={84} r={1.8} fill={INK} />
      <text x={135} y={79.6} fontSize={4.4} fill={INK} className="lw-fine">
        tab
      </text>
      <text x={135} y={91.6} fontSize={4.4} fill={INK} className="lw-fine" opacity={0.55}>
        net✕
      </text>
      <text x={126} y={112} fontSize={4.6} textAnchor="middle" fill={INK} className="lw-fine">
        + cookies
      </text>

      {/* the sandbox: a web worker running the WASIX binary */}
      <rect x={159.5} y={41} width={137} height={126} fill="none" stroke={INK} strokeWidth={0.9} strokeDasharray="3 2" />
      <rect x={162} y={38} width={36} height={7} fill={CREAM} />
      <text x={163.5} y={43.6} fontSize={4.8} fontWeight={700} fill={INK}>
        WORKER·WASIX
      </text>

      {/* app.wasm · HTTP :8000, as a rack */}
      <Block x={167} y={52} w={58} h={70} fill={VIOLET} />
      <rect x={167} y={52} width={58} height={70} fill="#fff" opacity={0} fillOpacity={0.35} className="lw-a lw-busy" />
      <text x={171} y={61.5} fontSize={7.2} fontWeight={800} fill={INK} className="lw-sans">
        app.wasm
      </text>
      <text x={171} y={69} fontSize={5.4} fill={INK}>
        HTTP :8000
      </text>
      <RackUnit y={73} b="" />
      <RackUnit y={84} b="lw-b2" />
      <RackUnit y={95} b="lw-b3" />
      <rect x={171} y={107} width={50} height={11} fill="#2b2160" stroke={INK} strokeWidth={0.8} />
      <text x={174} y={114.6} fontSize={5} fill="#4dff8a">
        200 OK
      </text>
      <text x={198} y={114.6} fontSize={5} fill={YELLOW} className="lw-fine">
        1ms
      </text>
      <Ferris x={202.5} y={40.6} p={1.6} />

      {/* SQLite drum */}
      <g>
        <path d="M241 66v40a22 5 0 0 0 44 0v-40" fill={INK} transform="translate(3 3)" />
        <path d="M241 66v40a22 5 0 0 0 44 0v-40" fill={YELLOW} stroke={INK} strokeWidth={1.2} />
        <path d="M241 79a22 5 0 0 0 44 0M241 92a22 5 0 0 0 44 0" fill="none" stroke={INK} strokeWidth={0.7} />
        <ellipse cx={263} cy={66} rx={22} ry={5} fill="#ffe98f" stroke={INK} strokeWidth={1.2} />
        <ellipse cx={263} cy={66} rx={22} ry={5} fill="#fff" opacity={0} className="lw-a lw-db-flash" />
        <text x={263} y={89} fontSize={7.2} fontWeight={800} textAnchor="middle" fill={INK} className="lw-sans">
          SQLite
        </text>
        <text x={263} y={102} fontSize={4.6} textAnchor="middle" fill={INK} className="lw-fine">
          sandbox fs
        </text>
      </g>
      {/* app <-> SQLite */}
      <g stroke={INK} strokeWidth={1} fill={INK}>
        <path d="M229 83H238" />
        <path d="M240 83l-3.6-2.3v4.6zM227 83l3.6-2.3v4.6z" stroke="none" />
      </g>
      <rect x={227} y={87} width={4} height={4} fill={RUST} stroke={INK} strokeWidth={0.5} className="lw-a lw-q" />

      {/* persist: true -> IndexedDB */}
      <path d="M263 113V132" stroke={INK} strokeWidth={1} strokeDasharray="2 1.5" fill="none" />
      <path d="M263 135l-2.6-3.6h5.2z" fill={INK} />
      <rect x={265} y={116} width={4} height={4} fill={YELLOW} stroke={INK} strokeWidth={0.5} className="lw-a lw-p" />
      <Block x={238} y={136} w={50} h={24} fill="#fffaf0" s={2.5} />
      <rect x={242} y={140} width={11} height={11} fill="#5b4bd6" stroke={INK} strokeWidth={0.8} />
      <rect x={244.5} y={140} width={6} height={3.6} fill="#e7e7e7" />
      <rect x={244} y={146} width={7} height={5} fill="#fff" />
      <text x={256} y={145.6} fontSize={5.2} fontWeight={800} fill={INK} className="lw-sans">
        IndexedDB
      </text>
      <text x={256} y={152.6} fontSize={4.6} fill="#6a3fd0">
        persist
      </text>
      <rect
        x={282.5}
        y={154}
        width={3}
        height={3}
        fill="#4dff8a"
        stroke={INK}
        strokeWidth={0.4}
        opacity={0}
        className="lw-a lw-idb-led"
      />

      {/* app.wasm arrived once, as static files */}
      <Block x={167} y={136} w={58} h={24} fill={YELLOW} s={2.5} />
      <text x={171} y={144.6} fontSize={5.2} fontWeight={800} fill={INK} className="lw-sans">
        bundle/
      </text>
      <text x={171} y={151.6} fontSize={4.6} fill={INK}>
        static files
      </text>
      <text x={171} y={157.6} fontSize={4.6} fill={INK} className="lw-fine">
        loaded ✓
      </text>

      {/* the console: how you start it, and what it's doing */}
      <rect x={34.5} y={127.5} width={117} height={37} fill={INK} />
      <rect x={33} y={126} width={117} height={37} fill="#1d1730" stroke={INK} strokeWidth={1.2} />
      <text x={36.5} y={133} fontSize={5.2} fill={YELLOW}>
        {"startApp({ persist: true })"}
      </text>
      <g clipPath={`url(#${clipLog})`}>
        <g className="lw-a lw-log" fontSize={5}>
          <text x={36.5} y={141} fill="#b8a9ff">
            ▸ server up in this tab
          </text>
          <text x={36.5} y={148} fill="#4dff8a">
            GET /guestbook 200
          </text>
          <text x={36.5} y={155} fill="#4dff8a">
            POST /guestbook 302
          </text>
          <text x={36.5} y={162} fill="#4dff8a">
            GET /guestbook 200
          </text>
          <text x={36.5} y={169} fill="#4dff8a">
            GET /guestbook 200
          </text>
        </g>
      </g>
      <rect x={142} y={155.5} width={3.2} height={5} fill="#4dff8a" className="lw-caret" />

      {/* packets, drawn last so they ride over everything */}
      <g className="lw-a lw-req">
        <rect x={88} y={63.5} width={17} height={9} fill={YELLOW} stroke={INK} strokeWidth={1} />
        <text x={96.5} y={70} fontSize={5.4} fontWeight={800} textAnchor="middle" fill={INK}>
          GET
        </text>
      </g>
      <g className="lw-a lw-res">
        <rect x={160} y={94.5} width={17} height={9} fill="#4dff8a" stroke={INK} strokeWidth={1} />
        <text x={168.5} y={101} fontSize={5.4} fontWeight={800} textAnchor="middle" fill={INK}>
          200
        </text>
      </g>
    </svg>
  );
};
