import React, { useId } from "react";
import type { ArtProps } from "./kit";
import "./laravel-tenants.css";

// Laravel Tenants: a cut-away apartment block where every floor is one
// tenant's own database (with its own lock). A courier holding the `acme`
// keycard (tenancy::run(&acme, …)) rides the elevator to acme's floor and
// files an invoice; a courier without a keycard bounces off the lobby door
// with "Err: no tenant". Drawn in the project site's look: cream graph paper,
// yellow highlighter boxes, hard black outlines + offset shadows, dark code
// panel. One shared 8s CSS timeline, paused (on a composed still frame)
// whenever the art is inactive.

const MONO = "ui-monospace, 'JetBrains Mono', 'SF Mono', Menlo, Consolas, monospace";
const SANS = "'Space Grotesk', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";
const INK = "#16130f";
const PAPER = "#fbf5e4";

const FLOORS = [
  { name: "tenant_initech", c: "#ff9fcf", tint: "#fde4ee", dk: "#d9559a" },
  { name: "tenant_acme", c: "#ffd84d", tint: "#fff3c4", dk: "#c79a00" },
  { name: "tenant_globex", c: "#8fd3ff", tint: "#e2f3fd", dk: "#2f8fcf" },
  { name: "tenant_hooli", c: "#9be3a6", tint: "#e4f7e5", dk: "#3e9e52" },
];
const FT = (i: number) => 24 + 26 * i; // floor top
const ACME = 1;

// Two-frame walk cycle, only during the walking stretches of the 8s loop.
function legKeys(name: string, walks: [number, number][], invert: boolean) {
  const rest = invert ? 0 : 1;
  const stops: string[] = [`0%{opacity:${rest}}`];
  for (const [a, b] of walks) {
    let on = true;
    for (let p = a; p < b - 0.01; p += 2) {
      stops.push(`${p.toFixed(2)}%{opacity:${on !== invert ? 0 : 1}}`);
      on = !on;
    }
    stops.push(`${b}%{opacity:${rest}}`);
  }
  stops.push(`100%{opacity:${rest}}`);
  return `@keyframes ${name}{${stops.join("")}}`;
}
const LEG_CSS = [
  legKeys("lt-legA1", [[0, 15], [20, 32]], false),
  legKeys("lt-legA2", [[0, 15], [20, 32]], true),
  legKeys("lt-legB1", [[28, 44], [66, 82]], false),
  legKeys("lt-legB2", [[28, 44], [66, 82]], true),
].join("");

/** Pixel courier, feet centred at (0,0), facing left. */
const Courier: React.FC<{ kind: "a" | "b" }> = ({ kind }) => {
  const a = kind === "a";
  const cap = a ? "#f0533f" : "#6f6a78";
  const coat = a ? "#2c2f73" : "#9a95a6";
  const coatDk = a ? "#1c1e4d" : "#77728a";
  const skin = "#f2c59b";
  return (
    <g shapeRendering="crispEdges">
      {/* legs: two frames */}
      <g className={a ? "lt-legA1" : "lt-legB1"}>
        <rect x={-3} y={-5} width={2} height={4} fill={coatDk} />
        <rect x={1} y={-5} width={2} height={4} fill={coatDk} />
        <rect x={-4} y={-1} width={3} height={1} fill={INK} />
        <rect x={0} y={-1} width={3} height={1} fill={INK} />
      </g>
      <g className={a ? "lt-legA2" : "lt-legB2"}>
        <rect x={-4} y={-5} width={2} height={3} fill={coatDk} />
        <rect x={-5} y={-2} width={2} height={1} fill={coatDk} />
        <rect x={2} y={-5} width={2} height={4} fill={coatDk} />
        <rect x={-6} y={-1} width={3} height={1} fill={INK} />
        <rect x={2} y={-1} width={3} height={1} fill={INK} />
      </g>
      {/* body */}
      <rect x={-4} y={-11} width={8} height={6} fill={coat} />
      <rect x={-4} y={-11} width={1} height={6} fill={coatDk} />
      {a && <rect x={1} y={-11} width={1} height={6} fill="#ffd84d" />}
      {/* head */}
      <rect x={-3} y={-16} width={6} height={5} fill={skin} />
      <rect x={-2} y={-14} width={1} height={1} fill={INK} />
      {!a && <rect x={-3} y={-12} width={2} height={1} fill="#c98a6a" />}
      {/* cap / hood */}
      <rect x={-3} y={-18} width={6} height={2} fill={cap} />
      {a ? <rect x={-6} y={-16} width={4} height={1} fill={cap} /> : <rect x={2} y={-16} width={2} height={5} fill={cap} />}
      {/* arm */}
      <rect x={-6} y={-10} width={3} height={2} fill={coat} />
      {/* keycard (acme) on a lanyard: only courier A has one */}
      {a && (
        <>
          <rect x={-1} y={-9} width={1} height={3} fill="#ffd84d" />
          <rect x={-2} y={-7} width={3} height={2} fill="#ffd84d" />
          <rect x={-2} y={-7} width={3} height={1} fill="#c79a00" />
        </>
      )}
    </g>
  );
};

/** Envelope ("Invoice::query()") held in front of a courier. */
const Envelope: React.FC = () => (
  <g>
    <rect x={-11} y={-12} width={7} height={5} fill="#fff" stroke={INK} strokeWidth={0.8} />
    <path d="M-11 -12 L-7.5 -9.2 L-4 -12" fill="none" stroke={INK} strokeWidth={0.6} />
    <rect x={-8.2} y={-9.6} width={1.4} height={1.4} fill="#f0533f" />
  </g>
);

const Lock: React.FC<{ x: number; y: number; shackle?: string; body?: React.ReactNode }> = ({ x, y, shackle, body }) => (
  <g>
    <path className={shackle} d={`M${x + 1.6} ${y} v-2.6 a2.4 2.4 0 0 1 4.8 0 v2.6`} fill="none" stroke={INK} strokeWidth={1.3} />
    <rect x={x} y={y} width={8} height={7} rx={0.8} fill="#3a3530" stroke={INK} strokeWidth={0.8} />
    {body}
    <rect x={x + 3.4} y={y + 2.2} width={1.2} height={2.6} fill="#ffd84d" />
  </g>
);

const Db: React.FC<{ x: number; y: number; c: string; dk: string }> = ({ x, y, c, dk }) => (
  <g>
    <path d={`M${x} ${y + 2} v12 a7 2.2 0 0 0 14 0 v-12`} fill={c} stroke={INK} strokeWidth={1} />
    <path d={`M${x} ${y + 6.5} a7 2.2 0 0 0 14 0 M${x} ${y + 10.5} a7 2.2 0 0 0 14 0`} fill="none" stroke={dk} strokeWidth={0.8} />
    <ellipse cx={x + 7} cy={y + 2} rx={7} ry={2.2} fill="#fff" stroke={INK} strokeWidth={1} />
  </g>
);

const Chip: React.FC<{ x: number; y: number; w: number; fill: string; text: string; size?: number }> = ({
  x,
  y,
  w,
  fill,
  text,
  size = 5.6,
}) => (
  <g>
    <rect x={x + 1} y={y + 1} width={w} height={8.5} fill={INK} />
    <rect x={x} y={y} width={w} height={8.5} fill={fill} stroke={INK} strokeWidth={0.8} />
    <text x={x + w / 2} y={y + 6.2} fontFamily={MONO} fontSize={size} fontWeight={700} fill={INK} textAnchor="middle">
      {text}
    </text>
  </g>
);

export const LaravelTenantsArt: React.FC<ArtProps> = ({ active, aspect }) => {
  const wide = aspect < 1.9; // 16:9 explorer pane: extra paper top & bottom
  const vb = wide ? "0 -12 384 216" : "0 0 384 192";
  const cabY = 146; // cabin top in the lobby
  const acmeT = FT(ACME);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (n: string) => `lt-${n}-${uid}`;

  return (
    <svg
      // remount when going inactive so the paused art rests on the composed
      // still frame again (activation resumes from that same frame: seamless)
      key={active ? "on" : "off"}
      viewBox={vb}
      preserveAspectRatio="xMidYMid slice"
      className={`lt-root absolute inset-0 w-full h-full block${active ? " lt-on" : ""}`}
      role="img"
      aria-label="Laravel Tenants: an apartment block where each floor is a tenant's own database; a query scoped to tenant acme rides the elevator to acme's floor, while an unscoped query is refused with Err: no tenant"
    >
      <style>{LEG_CSS}</style>
      <defs>
        <pattern id={id("dots")} width={8} height={8} patternUnits="userSpaceOnUse">
          <rect x={3.5} y={3.5} width={1} height={1} fill="#d8ccb0" />
        </pattern>
        <pattern id={id("hatch")} width={5} height={5} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={5} height={5} fill="#efe5cc" />
          <rect width={1.3} height={5} fill="#d6c7a6" />
        </pattern>
        <pattern id={id("tile")} width={8} height={4} patternUnits="userSpaceOnUse">
          <rect width={8} height={4} fill="#efe6d2" />
          <rect width={4} height={2} fill="#ddd0b4" />
          <rect x={4} y={2} width={4} height={2} fill="#ddd0b4" />
        </pattern>
      </defs>

      {/* graph paper */}
      <rect x={0} y={-12} width={384} height={216} fill={PAPER} />
      <rect x={0} y={-12} width={384} height={216} fill={`url(#${id("dots")})`} />

      {/* ── headline (site style) ───────────────────────────── */}
      <rect x={10} y={8} width={152} height={18} fill={INK} />
      <rect x={8} y={6} width={152} height={18} fill="#ffd84d" stroke={INK} strokeWidth={1.4} />
      <text x={13} y={19.6} fontFamily={SANS} fontSize={13} fontWeight={700} fill={INK} textLength={141} lengthAdjust="spacingAndGlyphs">
        Isolated databases
      </text>
      <text x={9} y={40} fontFamily={SANS} fontSize={12.5} fontWeight={700} fill={INK} textLength={86} lengthAdjust="spacingAndGlyphs">
        for every tenant
      </text>
      <g transform="translate(100 31)" fill="none" stroke="#f0533f" strokeWidth={1.2} strokeLinejoin="round">
        <path d="M0 2 L4 0 L8 2 L8 7 L4 9 L0 7 Z M0 2 L4 4 L8 2 M4 4 V9" />
      </g>
      <text x={112} y={40} fontFamily={SANS} fontSize={8} fontWeight={700} fill="#f0533f">
        Laravel
      </text>
      <Chip x={8} y={48} w={48} fill="#ff9fcf" text="LARAVEL RUST" size={5} />
      <Chip x={60} y={48} w={104} fill="#8fd3ff" text="PG · MYSQL · MARIADB · SQLITE" size={5} />

      {/* ── code panel ─────────────────────────────────────── */}
      <rect x={10} y={66} width={164} height={122} fill={INK} />
      <rect x={8} y={64} width={164} height={122} fill="#121110" stroke={INK} strokeWidth={1.4} />
      <rect x={8} y={64} width={164} height={11} fill="#8fd3ff" stroke={INK} strokeWidth={1.4} />
      <rect x={12} y={67} width={5} height={5} fill="#f0533f" stroke={INK} strokeWidth={0.7} />
      <rect x={19} y={67} width={5} height={5} fill="#ffd84d" stroke={INK} strokeWidth={0.7} />
      <rect x={26} y={67} width={5} height={5} fill="#9be3a6" stroke={INK} strokeWidth={0.7} />
      <text x={36} y={71.8} fontFamily={MONO} fontSize={5.6} fontWeight={700} fill={INK}>
        example.rs
      </text>
      {/* execution highlights */}
      <g className="lt-hlA">
        <rect x={9} y={91} width={162} height={33} fill="#ffd84d" opacity={0.16} />
        <rect x={9} y={91} width={2} height={33} fill="#ffd84d" />
      </g>
      <g className="lt-hlB">
        <rect x={9} y={136} width={162} height={23} fill="#ff5f57" opacity={0.17} />
        <rect x={9} y={136} width={2} height={23} fill="#ff5f57" />
      </g>
      <g fontFamily={MONO} fontSize={6.6} fill="#ece6da" xmlSpace="preserve">
        <text x={14} y={86} fill="#8b857a">
          // one tenant per async scope
        </text>
        <text x={14} y={98}>
          <tspan fill="#8fd3ff">tenancy</tspan>::<tspan fill="#ffd84d">run</tspan>(&amp;
          <tspan fill="#ffd84d" fontWeight={700}>acme</tspan>, <tspan fill="#ff8a6e">async</tspan> {"{"}
        </text>
        <text x={14} y={108.5}>
          {"  "}
          <tspan fill="#9be3a6">Invoice</tspan>::<tspan fill="#8fd3ff">query</tspan>().<tspan fill="#8fd3ff">get</tspan>().
          <tspan fill="#ff8a6e">await</tspan>
        </text>
        <text x={14} y={119}>{"}).await?;"}</text>
        <text x={14} y={133} fill="#8b857a">
          // outside the scope
        </text>
        <text x={14} y={144.5}>
          <tspan fill="#9be3a6">Invoice</tspan>::<tspan fill="#8fd3ff">query</tspan>().<tspan fill="#8fd3ff">get</tspan>().
          <tspan fill="#ff8a6e">await</tspan>
        </text>
        <text x={14} y={180} fill="#8b857a" fontSize={6}>
          <tspan fill="#9be3a6">$</tspan> cargo add laravel-tenants
        </text>
      </g>
      <Chip x={60} y={112.6} w={50} fill="#9be3a6" text="tenant_acme" />
      <text x={114} y={119} fontFamily={MONO} fontSize={5.4} fill="#8b857a">
        ← runs here
      </text>
      <Chip x={14} y={149} w={56} fill="#ff6b62" text="Err(NoTenant)" />
      <rect x={14} y={165} width={154} height={0.6} fill="#3a3732" />

      {/* ── the building ───────────────────────────────────── */}
      <rect x={176} y={170} width={208} height={40} fill={`url(#${id("hatch")})`} />
      <rect x={176} y={169.2} width={208} height={1.6} fill={INK} />

      {/* antenna + water tank + rooftop sign */}
      <rect x={210} y={4} width={1} height={16} fill={INK} />
      <rect x={207} y={8} width={7} height={1} fill={INK} />
      <circle className="lt-beacon" cx={210.5} cy={3.5} r={1.8} fill="#f0533f" />
      <rect x={324} y={9} width={12} height={10} rx={1} fill="#c9b892" stroke={INK} strokeWidth={1} />
      <path d="M323 9 L330 5 L337 9 Z" fill="#a89770" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
      <rect x={244} y={14} width={1} height={6} fill={INK} />
      <rect x={300} y={14} width={1} height={6} fill={INK} />
      <rect x={229} y={5} width={88} height={11} fill={INK} />
      <rect x={227} y={3} width={88} height={11} fill="#ffd84d" stroke={INK} strokeWidth={1.2} />
      <rect x={231} y={6.5} width={4} height={4} fill={INK} />
      <text x={238} y={11.4} fontFamily={MONO} fontSize={6.8} fontWeight={700} fill={INK}>
        laravel-tenants
      </text>

      {/* building body with hard shadow */}
      <rect x={199} y={22} width={144} height={150} fill={INK} />
      <rect x={196} y={19} width={144} height={151} fill="#f4ecd8" stroke={INK} strokeWidth={1.6} />
      <rect x={196} y={19} width={144} height={5} fill="#d9cbab" stroke={INK} strokeWidth={1.2} />

      {/* elevator shaft */}
      <rect x={202} y={24} width={24} height={146} fill="#2a2620" />
      <rect x={204.5} y={24} width={0.8} height={146} fill="#4b453b" />
      <rect x={222.7} y={24} width={0.8} height={146} fill="#4b453b" />
      <circle cx={214} cy={26.5} r={2.2} fill="#8b857a" stroke={INK} strokeWidth={0.6} />

      {/* tenant floors */}
      {FLOORS.map((f, i) => {
        const T = FT(i);
        const isAcme = i === ACME;
        return (
          <g key={f.name}>
            <rect x={227} y={T} width={109} height={26} fill={f.tint} />
            {isAcme && <rect className="lt-hl" x={227} y={T} width={109} height={25} fill="#ffd84d" />}
            <rect x={268} y={T} width={0.8} height={3} fill={INK} />
            <rect x={266.4} y={T + 3} width={4} height={1.6} fill={INK} />
            <Chip x={230} y={T + 3} w={54} fill={f.c} text={f.name} size={5.2} />
            {[0, 1, 2].map((r) => {
              const fresh = isAcme && r === 2;
              return (
                <g key={r} className={fresh ? "lt-newrow" : undefined}>
                  <rect x={230} y={T + 15 + r * 3.4} width={4} height={2} fill={fresh ? "#f0533f" : f.dk} />
                  <rect x={235.5} y={T + 15 + r * 3.4} width={22 - r * 3} height={2} fill={fresh ? "#e2b400" : "#b7ab93"} />
                  <rect x={259} y={T + 15 + r * 3.4} width={10} height={2} fill={fresh ? "#e2b400" : "#cfc4ad"} />
                </g>
              );
            })}
            {isAcme ? (
              <Lock
                x={297}
                y={T + 12}
                shackle="lt-unlock"
                body={<rect className="lt-lockok" x={297} y={T + 12} width={8} height={7} rx={0.8} fill="#3e9e52" stroke={INK} strokeWidth={0.8} />}
              />
            ) : (
              <g className="lt-shake">
                <Lock x={297} y={T + 12} />
              </g>
            )}
            <Db x={313} y={T + 5} c={f.c} dk={f.dk} />
            <rect x={336} y={T + 6} width={4} height={10} fill={isAcme ? "#ffd84d" : "#9fd4f0"} stroke={INK} strokeWidth={0.8} />
            <rect x={226} y={T + 3} width={1.6} height={22} fill="#8b857a" />
            <rect x={196} y={T + 25} width={144} height={1.6} fill={INK} />
          </g>
        );
      })}

      {/* acme: highlighter sweep, new invoice, +1 */}
      <g className="lt-plus">
        <rect x={288} y={acmeT + 3} width={13} height={8} fill="#9be3a6" stroke={INK} strokeWidth={0.7} />
        <text x={294.5} y={acmeT + 8.8} fontFamily={MONO} fontSize={5.4} fontWeight={700} fill={INK} textAnchor="middle">
          +1
        </text>
      </g>

      {/* lobby */}
      <rect x={227} y={128} width={109} height={42} fill="#efe7d4" />
      <rect x={227} y={165} width={109} height={4.4} fill={`url(#${id("tile")})`} />
      <rect x={232} y={133} width={36} height={8} fill="#fff" stroke={INK} strokeWidth={0.8} />
      <text x={250} y={138.8} fontFamily={MONO} fontSize={5} fontWeight={700} fill={INK} textAnchor="middle">
        LOBBY
      </text>
      {/* tenant directory board */}
      <rect x={276} y={132} width={30} height={22} fill="#3a3530" stroke={INK} strokeWidth={0.8} />
      {FLOORS.map((f, i) => (
        <g key={f.name}>
          <rect x={279} y={135 + i * 4.6} width={3} height={2.4} fill={f.c} />
          <rect x={284} y={135 + i * 4.6} width={18 - (i % 2) * 4} height={2.4} fill="#cfc4ad" />
        </g>
      ))}
      <rect x={290} y={154} width={0.8} height={11} fill={INK} />
      {/* potted plant */}
      <rect x={316} y={158} width={7} height={7} fill="#c7643f" stroke={INK} strokeWidth={0.7} />
      <path d="M319.5 158 q-5 -6 -3 -11 q3 4 3 11 q0 -8 4 -10 q1 6 -4 10" fill="#3e9e52" stroke={INK} strokeWidth={0.6} />
      {/* call button */}
      <rect x={229} y={146} width={5} height={7} fill="#3a3530" />
      <rect x={230.5} y={147.5} width={2} height={2} fill="#ffd84d" />
      {/* door: right wall with a sliding glass door */}
      <rect x={336} y={128} width={4} height={18} fill="#d9cbab" />
      <rect x={336} y={145} width={4} height={24.5} fill="#3a3530" />
      <rect className="lt-door" x={336.2} y={145} width={3.6} height={24.5} fill="#8fd3ff" stroke={INK} strokeWidth={0.8} />
      <rect x={335} y={144} width={6} height={1.4} fill={INK} />

      {/* keycard reader outside the door */}
      <rect x={344} y={148} width={6} height={10} rx={0.8} fill="#3a3530" stroke={INK} strokeWidth={0.8} />
      <rect x={345.5} y={154} width={3} height={2.6} fill="#8b857a" />
      <circle cx={347} cy={151} r={1.4} fill="#5e5850" />
      <circle className="lt-ledok" cx={347} cy={151} r={1.5} fill="#5fe07a" />
      <circle className="lt-lederr" cx={347} cy={151} r={1.5} fill="#ff4d3d" />

      {/* cable + cabin */}
      <rect className="lt-cable" x={213.5} y={28} width={1} height={cabY - 28} fill="#a39a88" />
      <g className="lt-cab">
        <rect x={203} y={cabY} width={22} height={22} fill="#f8eed2" />
        <rect x={203} y={cabY + 16} width={22} height={6} fill="#e6d8b4" />
      </g>

      {/* courier A (acme keycard) */}
      <g transform="translate(370 169)">
        <g className="lt-a">
          <Courier kind="a" />
          <g className="lt-env">
            <Envelope />
          </g>
        </g>
      </g>

      {/* cabin front frame (drawn over the courier) */}
      <g className="lt-cab">
        <rect x={203} y={cabY} width={22} height={22} fill="none" stroke={INK} strokeWidth={1.2} />
        <rect x={203} y={cabY} width={22} height={5.5} fill="#8b857a" stroke={INK} strokeWidth={1} />
        <g className="lt-plate">
          <rect x={203} y={cabY} width={22} height={5.5} fill="#ffd84d" stroke={INK} strokeWidth={1} />
          <text x={214} y={cabY + 4.4} fontFamily={MONO} fontSize={4.8} fontWeight={700} fill={INK} textAnchor="middle">
            acme
          </text>
        </g>
      </g>

      {/* courier B (no keycard) */}
      <g transform="translate(355 169)">
        <g className="lt-b">
          <g className="lt-bflip">
            <Courier kind="b" />
            <Envelope />
          </g>
          <g className="lt-dizzy">
            <g className="lt-spin">
              <rect x={-5} y={-22} width={2} height={2} fill="#ffd84d" stroke={INK} strokeWidth={0.4} />
              <rect x={3} y={-23} width={2} height={2} fill="#ff9fcf" stroke={INK} strokeWidth={0.4} />
              <rect x={-1} y={-25} width={2} height={2} fill="#8fd3ff" stroke={INK} strokeWidth={0.4} />
            </g>
          </g>
        </g>
      </g>

      {/* Err: no tenant stamp */}
      <g transform="translate(362 128) rotate(-5)">
        <g className="lt-stamp">
          <rect x={-19} y={-12} width={40} height={20} fill={INK} />
          <rect x={-21} y={-14} width={40} height={20} fill="#ff6b62" stroke={INK} strokeWidth={1.2} />
          <text x={-1} y={-6.6} fontFamily={MONO} fontSize={6} fontWeight={700} fill={INK} textAnchor="middle">
            Err:
          </text>
          <text x={-1} y={1.8} fontFamily={MONO} fontSize={6} fontWeight={700} fill={INK} textAnchor="middle">
            no tenant
          </text>
        </g>
      </g>
    </svg>
  );
};
