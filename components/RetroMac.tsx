import React, { useRef, useState } from "react";
import { motion, type Variants } from "framer-motion";
import { PixelCanvas } from "./ProjectsBackdrop";
import "./retro-mac.css";

// A compact 80s all-in-one computer standing on a Memphis-style desk in the
// foreground of the home scene. Everything is modelled in centimetres and
// projected with the scene's own camera (vanishing point = horizon centre at
// (600, 630) of the 1200×900 viewBox), so the desk edges and the computer's
// receding edges run into the same point as the grid, seen from the same low
// eye height as the Ferrari. The CRT shows a real, clickable mini MateffyOS
// (HTML mapped onto the glass with a matrix3d homography). All geometry is
// computed once at module load (pure maths, SSR safe); after the entrance
// nothing animates.

// ── Camera ──────────────────────────────────────────────────────────────────

type V3 = [number, number, number];
type P2 = [number, number];

const F = 930; // focal length in viewBox units
const CX = 600;
const CY = 630; // horizon
const EYE = 16.8; // eye height above the desk top (cm): a low, "on the desk" camera

const project = ([x, y, z]: V3): P2 => [CX + (F * x) / z, CY - (F * y) / z];

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: V3): V3 => scale(a, 1 / Math.hypot(a[0], a[1], a[2]));
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const f2 = (n: number) => Math.round(n * 100) / 100;
const path = (pts: P2[]) => `M${pts.map(([x, y]) => `${f2(x)} ${f2(y)}`).join("L")}Z`;

// ── Lighting ────────────────────────────────────────────────────────────────

type RGB = [number, number, number];
const KEY = norm([-0.55, 0.7, -0.5]); // soft key from the upper left, in front
const SUN = norm([-0.55, 0.2, 0.8]); // sunset rim light from behind the scene centre
const hex = ([r, g, b]: RGB) =>
  `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;

const lit = (base: RGB, n: V3, { amb = 0.5, key = 0.52, sun = 0.42, spec = 0 } = {}): RGB => {
  const k = Math.max(0, dot(n, KEY));
  const s = Math.max(0, dot(n, SUN));
  const under = Math.max(0, -n[1]);
  const i = amb + key * k;
  return [
    base[0] * i + 255 * sun * s * 0.55 + spec * 255 - 18 * under,
    base[1] * i + 140 * sun * s * 0.55 + spec * 245 - 26 * under,
    base[2] * i + 105 * sun * s * 0.55 + spec * 230 - 4 * under,
  ];
};

// ── Shapes ──────────────────────────────────────────────────────────────────

type Face = { pts: V3[]; n: V3; kind: "face" | "edge" | "corner"; a?: V3[]; b?: V3[]; na?: V3; nb?: V3 };

/** A box with every edge chamfered (convex, 26 faces), in local coords */
function chamferBox(lo: V3, hi: V3, c: number | V3): Face[] {
  const cc: V3 = typeof c === "number" ? [c, c, c] : c;
  const at = (corner: V3, axis: number): V3 => {
    const p: V3 = [corner[0] ? hi[0] : lo[0], corner[1] ? hi[1] : lo[1], corner[2] ? hi[2] : lo[2]];
    for (let k = 0; k < 3; k++) if (k !== axis) p[k] += corner[k] ? -cc[k] : cc[k];
    return p;
  };
  const axisN = (axis: number, side: number): V3 => {
    const n: V3 = [0, 0, 0];
    n[axis] = side ? 1 : -1;
    return n;
  };
  const faces: Face[] = [];
  for (let a = 0; a < 3; a++) {
    const [u, v] = [0, 1, 2].filter((k) => k !== a);
    for (const s of [0, 1]) {
      const pts = ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([cu, cv]) => {
        const corner: V3 = [0, 0, 0];
        corner[a] = s;
        corner[u] = cu;
        corner[v] = cv;
        return at(corner, a);
      });
      faces.push({ pts, n: axisN(a, s), kind: "face" });
    }
  }
  // edge strips: the edge runs along axis e, between the faces of axes a and b
  for (let e = 0; e < 3; e++) {
    const [a, b] = [0, 1, 2].filter((k) => k !== e);
    for (const sa of [0, 1])
      for (const sb of [0, 1]) {
        const c0: V3 = [0, 0, 0];
        c0[a] = sa;
        c0[b] = sb;
        const c1: V3 = [...c0] as V3;
        c1[e] = 1;
        const A = [at(c0, a), at(c1, a)];
        const B = [at(c0, b), at(c1, b)];
        const na = axisN(a, sa);
        const nb = axisN(b, sb);
        faces.push({ pts: [A[0], B[0], B[1], A[1]], n: norm(add(na, nb)), kind: "edge", a: A, b: B, na, nb });
      }
  }
  for (const x of [0, 1])
    for (const y of [0, 1])
      for (const z of [0, 1]) {
        const corner: V3 = [x, y, z];
        faces.push({
          pts: [at(corner, 0), at(corner, 1), at(corner, 2)],
          n: norm([x ? 1 : -1, y ? 1 : -1, z ? 1 : -1]),
          kind: "corner",
        });
      }
  return faces;
}

/** Placement of a local object on the desk: yaw about its pivot, then translate */
function frame(pivotLocal: V3, at: V3, yawDeg: number) {
  const t = (yawDeg * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const rot = ([x, y, z]: V3): V3 => [x * c + z * s, y, -x * s + z * c];
  const world = (p: V3): V3 => add(at, rot([p[0] - pivotLocal[0], p[1] - pivotLocal[1], p[2] - pivotLocal[2]]));
  return { rot, world, p: (p: V3) => project(world(p)) };
}

const facing = (nWorld: V3, pWorld: V3) => dot(nWorld, scale(pWorld, -1)) > 0;

type Grad = { id: string; from: P2; to: P2; stops: [number, string][] };
type Shape = { d: string; fill: string; grad?: Grad };

let gradSeq = 0;
/** Render a chamfered box: visible faces only; edge strips get a 3-stop gradient so they read as rounded */
function renderBox(
  faces: Face[],
  fr: ReturnType<typeof frame>,
  base: RGB,
  prefix: string,
  opts: { spec?: number; tint?: (c: RGB) => RGB } = {},
): Shape[] {
  const tint = opts.tint ?? ((c: RGB) => c);
  const out: Shape[] = [];
  for (const f of faces) {
    const nW = fr.rot(f.n);
    const centre = scale(f.pts.reduce((acc, p) => add(acc, p), [0, 0, 0] as V3), 1 / f.pts.length);
    if (!facing(nW, fr.world(centre))) continue;
    const pts = f.pts.map(fr.p);
    if (f.kind === "edge" && f.a && f.b && f.na && f.nb) {
      const ca = tint(lit(base, fr.rot(f.na)));
      const cb = tint(lit(base, fr.rot(f.nb)));
      const mid = tint(lit(base, nW, { spec: opts.spec ?? 0.1 }));
      const from = lerp2(fr.p(f.a[0]), fr.p(f.a[1]), 0.5);
      const to = lerp2(fr.p(f.b[0]), fr.p(f.b[1]), 0.5);
      const id = `${prefix}-g${gradSeq++}`;
      out.push({
        d: path(pts),
        fill: `url(#${id})`,
        grad: { id, from, to, stops: [[0, hex(ca)], [0.5, hex(mid)], [1, hex(cb)]] },
      });
    } else {
      out.push({ d: path(pts), fill: hex(tint(lit(base, nW))) });
    }
  }
  return out;
}

// Homography: map a w×h div onto quad (TL, TR, BR, BL) → CSS matrix3d
function quadMatrix(w: number, h: number, q: P2[], origin: P2): string {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q.map(([x, y]) => [x - origin[0], y - origin[1]]);
  const dx1 = x1 - x2,
    dx2 = x3 - x2,
    dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2,
    dy2 = y3 - y2,
    dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den;
  const hh = (dx1 * dy3 - dx3 * dy1) / den;
  const a = (x1 - x0 + g * x1) / w;
  const b = (x3 - x0 + hh * x3) / h;
  const d = (y1 - y0 + g * y1) / w;
  const e = (y3 - y0 + hh * y3) / h;
  const m = [a, d, 0, g / w, b, e, 0, hh / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.map((v) => +v.toFixed(8)).join(",")})`;
}

function convexHull(points: P2[]): P2[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: P2[] = [];
  for (const pt of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], pt) <= 0) lower.pop();
    lower.push(pt);
  }
  const upper: P2[] = [];
  for (const pt of p.reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], pt) <= 0) upper.pop();
    upper.push(pt);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

// ── The stage (foreignObject in scene units) ─────────────────────────────────

const STAGE = { x: 700, y: 430, w: 560, h: 500 };
const O: P2 = [STAGE.x, STAGE.y];
const VIEWBOX = `${STAGE.x} ${STAGE.y} ${STAGE.w} ${STAGE.h}`;

// ── Desk ────────────────────────────────────────────────────────────────────

const DESK = { left: 31, right: 140, front: 92, back: 176, thick: 3.6 };
const deskY = -EYE;
const dp = (x: number, y: number, z: number) => project([x, y, z]);

const desk = (() => {
  const { left: L, right: R, front: Z0, back: Z1, thick: T } = DESK;
  const top = [dp(L, deskY, Z0), dp(L, deskY, Z1), dp(R, deskY, Z1), dp(R, deskY, Z0)];
  const lip = 0.6; // chrome nosing
  const front = [dp(L, deskY - lip, Z0), dp(R, deskY - lip, Z0), dp(R, deskY - T, Z0), dp(L, deskY - T, Z0)];
  const nosing = [dp(L, deskY, Z0), dp(R, deskY, Z0), dp(R, deskY - lip, Z0), dp(L, deskY - lip, Z0)];
  const end = [dp(L, deskY, Z0), dp(L, deskY, Z1), dp(L, deskY - T, Z1), dp(L, deskY - T, Z0)];
  const endChrome = [dp(L, deskY, Z0), dp(L, deskY, Z1), dp(L, deskY - lip, Z1), dp(L, deskY - lip, Z0)];
  const stripe = [dp(L, deskY - 1.8, Z0), dp(R, deskY - 1.8, Z0), dp(R, deskY - 2.2, Z0), dp(L, deskY - 2.2, Z0)];
  const stripeEnd = [dp(L, deskY - 1.8, Z0), dp(L, deskY - 1.8, Z1), dp(L, deskY - 2.2, Z1), dp(L, deskY - 2.2, Z0)];

  // Chrome tube legs (cylinders seen as bars with a specular stripe)
  const leg = (x: number, z: number, r: number) => {
    const yTop = deskY - T;
    const yBot = deskY - 74;
    const a = dp(x - r, yTop, z);
    const ta = dp(x - r, yBot, z);
    const b = dp(x + r, yTop, z);
    const tb = dp(x + r, yBot, z);
    return { d: path([a, b, tb, ta]), x0: a[0], x1: b[0] };
  };
  const legs = [leg(L + 5, Z1 - 5, 1.6), leg(L + 5, Z0 + 4, 1.6)];

  // Terrazzo / Memphis confetti lying in the desk plane (deterministic)
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const CONF = ["#2fb7b0", "#ffc93c", "#1e1433", "#ff5fa2", "#7a5cff", "#ffffff"];
  const confetti: { d: string; fill: string }[] = [];
  for (let i = 0; i < 420; i++) {
    const x = L + 1.5 + rnd() * (R - L - 3);
    const z = Z0 + 1.2 + rnd() * (Z1 - Z0 - 2.5);
    const size = 0.35 + rnd() * 0.75;
    const ang = rnd() * Math.PI;
    const kind = rnd();
    const col = CONF[Math.floor(rnd() * CONF.length)];
    const ca = Math.cos(ang) * size;
    const sa = Math.sin(ang) * size;
    let pts: P2[];
    if (kind < 0.45) {
      pts = [
        dp(x - ca, deskY, z - sa),
        dp(x + ca, deskY, z + sa),
        dp(x + ca - sa * 0.25, deskY, z + sa + ca * 0.25),
        dp(x - ca - sa * 0.25, deskY, z - sa + ca * 0.25),
      ];
    } else if (kind < 0.75) {
      pts = [dp(x + ca, deskY, z + sa), dp(x - sa, deskY, z + ca), dp(x - ca * 0.8, deskY, z - sa * 0.8)];
    } else {
      const h = size * 0.45;
      pts = [dp(x - h, deskY, z - h), dp(x + h, deskY, z - h), dp(x + h, deskY, z + h), dp(x - h, deskY, z + h)];
    }
    confetti.push({ d: path(pts), fill: col });
  }

  return {
    top: path(top),
    front: path(front),
    nosing: path(nosing),
    end: path(end),
    endChrome: path(endChrome),
    stripe: path(stripe),
    stripeEnd: path(stripeEnd),
    legs,
    confetti,
    backY: top[1][1],
    frontY: top[0][1],
    frontBottom: front[3][1],
  };
})();

// ── Computer ────────────────────────────────────────────────────────────────

const M = { W: 24.5, H: 33.5, D: 27, foot: 1.7 };
const MAC = frame([M.W / 2, 0, 0], [50.6, deskY, 112], 10);
const BEIGE: RGB = [234, 221, 188]; // slightly yellowed platinum
const FOOT: RGB = [196, 184, 156];

const macShapes = (() => {
  const foot = renderBox(chamferBox([0.9, 0, 0.9], [M.W - 0.9, M.foot + 0.6, M.D - 2.5], 0.35), MAC, FOOT, "mf", {
    tint: (c) => [c[0] * 0.72, c[1] * 0.7, c[2] * 0.74],
  });
  const body = renderBox(chamferBox([0, M.foot, 0], [M.W, M.H, M.D], [1.25, 1.1, 1.25]), MAC, BEIGE, "mb", { spec: 0.12 });
  return { foot, body };
})();

/** Point on the front plane (z = 0 is the bezel surface; positive z goes into the case) */
const fp = (x: number, y: number, z = 0) => MAC.p([x, y, z]);
const fpath = (rect: [number, number, number, number], z = 0) => {
  const [x0, y0, x1, y1] = rect;
  return path([fp(x0, y1, z), fp(x1, y1, z), fp(x1, y0, z), fp(x0, y0, z)]);
};
/** Point on the left side (z along the depth, y up) */
const sideP = (z: number, y: number, x = 0) => MAC.p([x, y, z]);

const FRONT_N = MAC.rot([0, 0, -1]);

// Screen bezel: a sloped recess around the CRT
const SCR = { x0: 2.35, x1: M.W - 2.35, y0: 13.9, y1: 30.9, inset: 1.05, depth: 1.5 };
const GLASS = { x0: SCR.x0 + SCR.inset, x1: SCR.x1 - SCR.inset, y0: SCR.y0 + SCR.inset, y1: SCR.y1 - SCR.inset };

const recess = (() => {
  const o = (x: number, y: number): V3 => [x, y, 0];
  const i = (x: number, y: number): V3 => [x, y, SCR.depth];
  const { x0, x1, y0, y1 } = SCR;
  const { x0: X0, x1: X1, y0: Y0, y1: Y1 } = GLASS;
  const walls: { pts: V3[]; n: V3 }[] = [
    { pts: [o(x0, y1), o(x1, y1), i(X1, Y1), i(X0, Y1)], n: norm([0, -SCR.depth, -SCR.inset]) },
    { pts: [o(x0, y0), i(X0, Y0), i(X1, Y0), o(x1, y0)], n: norm([0, SCR.depth, -SCR.inset]) },
    { pts: [o(x0, y0), o(x0, y1), i(X0, Y1), i(X0, Y0)], n: norm([SCR.depth, 0, -SCR.inset]) },
    { pts: [o(x1, y0), i(X1, Y0), i(X1, Y1), o(x1, y1)], n: norm([-SCR.depth, 0, -SCR.inset]) },
  ];
  return walls.map((w) => ({ d: path(w.pts.map(MAC.p)), fill: hex(lit(BEIGE, MAC.rot(w.n), { amb: 0.4, key: 0.42 })) }));
})();

// Glass quad (where the CRT sits) and its homography
const GLASS_PX = { w: 200, h: 162 };
const glassQuad: P2[] = [
  fp(GLASS.x0, GLASS.y1, SCR.depth),
  fp(GLASS.x1, GLASS.y1, SCR.depth),
  fp(GLASS.x1, GLASS.y0, SCR.depth),
  fp(GLASS.x0, GLASS.y0, SCR.depth),
];
const GLASS_MATRIX = quadMatrix(GLASS_PX.w, GLASS_PX.h, glassQuad, O);

/** A rectangle on the front face (cm), rotated in-plane by deg, as a matrix3d for a w×h div */
const frontMatrix = (cx: number, cy: number, wcm: number, hcm: number, deg: number, wpx: number, hpx: number, z = -0.06) => {
  const t = (deg * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const corner = (dx: number, dy: number) => fp(cx + dx * c - dy * s, cy + dx * s + dy * c, z);
  const q = [corner(-wcm / 2, hcm / 2), corner(wcm / 2, hcm / 2), corner(wcm / 2, -hcm / 2), corner(-wcm / 2, -hcm / 2)];
  return quadMatrix(wpx, hpx, q, O);
};

const NOTE_PX = { w: 84, h: 78 };
const NOTE_MATRIX = frontMatrix(8.3, 6.0, 5.6, 5.2, 4, NOTE_PX.w, NOTE_PX.h);

/** SVG affine for flat decals on the front face: 1 user unit = 0.1 cm */
const frontAffine = (x: number, y: number) => {
  const p0 = fp(x, y);
  const px = fp(x + 1, y);
  const py = fp(x, y - 1);
  const m = [(px[0] - p0[0]) / 10, (px[1] - p0[1]) / 10, (py[0] - p0[0]) / 10, (py[1] - p0[1]) / 10, p0[0], p0[1]];
  return `matrix(${m.map((v) => +v.toFixed(4)).join(",")})`;
};

const details = (() => {
  const bay: [number, number, number, number] = [12.6, 6.4, 21.6, 9.5];
  const slot: [number, number, number, number] = [13.4, 7.65, 20.8, 8.25];
  const seamZ = 4.2;
  const seam = [sideP(seamZ, M.foot + 0.9), sideP(seamZ, M.H - 1.2)];
  const seamLip = [sideP(seamZ + 0.22, M.foot + 0.9), sideP(seamZ + 0.22, M.H - 1.2)];
  const vents: string[] = [];
  for (let k = 0; k < 9; k++) {
    const y = M.H - 4.2 - k * 1.15;
    vents.push(path([sideP(13.5, y), sideP(23.2, y), sideP(23.2, y - 0.5), sideP(13.5, y - 0.5)]));
  }
  const ring = (g: number) =>
    path(
      [
        [-g, -g],
        [M.W + g, -g],
        [M.W + g, M.D + g],
        [-g, M.D + g],
      ].map(([x, z]) => MAC.p([x, 0, z])),
    );
  // cast shadow: the footprint plus the top corners pushed along -KEY onto the desk
  const sh = (p: V3): P2 => {
    const w = MAC.world(p);
    const t = (w[1] - deskY) / KEY[1];
    return project([w[0] - KEY[0] * t, deskY, w[2] - KEY[2] * t]);
  };
  const pts: P2[] = [];
  for (const [x, z] of [
    [0, 0],
    [M.W, 0],
    [M.W, M.D],
    [0, M.D],
  ]) {
    pts.push(MAC.p([x, 0, z]));
    pts.push(sh([x, M.H, z]));
  }
  return {
    bay: fpath(bay),
    bayLip: path([fp(bay[0], bay[1]), fp(bay[2], bay[1]), fp(bay[2] - 0.25, bay[1] + 0.35), fp(bay[0] + 0.25, bay[1] + 0.35)]),
    slot: fpath(slot),
    slotLip: path([fp(slot[0], slot[1]), fp(slot[2], slot[1]), fp(slot[2], slot[1] + 0.14), fp(slot[0], slot[1] + 0.14)]),
    eject: fpath([19.5, 5.3, 20.9, 5.8]),
    led: fp(11.2, 8.0),
    seam: path([seam[0], seam[1], seamLip[1], seamLip[0]]),
    seamLine: seam,
    vents,
    shadowRings: [4, 3, 2.2, 1.5, 0.9, 0.4, 0.1].map(ring),
    cast: path(convexHull(pts)),
    shadowFrom: MAC.p([M.W / 2, 0, M.D / 2]),
    shadowTo: sh([M.W, M.H, M.D]),
    footGap: path([fp(0.9, M.foot + 0.02), fp(M.W - 0.9, M.foot + 0.02), fp(M.W - 0.9, M.foot - 0.5), fp(0.9, M.foot - 0.5)]),
  };
})();

const CONTACT = MAC.p([M.W / 2, 0, 0]);
const MAC_TOP = MAC.p([M.W / 2, M.H, 0]);
const GRAD_DEFS: Grad[] = [...macShapes.foot, ...macShapes.body].flatMap((s) => (s.grad ? [s.grad] : []));

// ── Pixel art bits ──────────────────────────────────────────────────────────

const PIX: Record<string, string> = {
  k: "#1e1433",
  y: "#ffd36b",
  Y: "#fff3b0",
  o: "#e8a33c",
  w: "#ffffff",
  m: "#d4418e",
};
const FOLDER = [
  "................",
  ".kkkkk..........",
  "kYYYYYk.........",
  "kYyyyyykkkkkkkk.",
  "kyyyyyyyyyyyyyyk",
  "kykkkkkkkkkkkkkk",
  "kyoYYYYYYYYYYYYk",
  "kyoyyyyyyyyyyyyk",
  "kyoyyyyyyyyyyyyk",
  "kyoyyyyyyyyyyyyk",
  "kyoyyyyyyyyyyyyk",
  "kyoyyyyyyyyyyyyk",
  "kyoooooooooooook",
  ".kkkkkkkkkkkkkk.",
];
const DOC = [
  "..kkkkkkkkk.....",
  "..kwwwwwwwkk....",
  "..kwwwwwwwkwk...",
  "..kwkkkkwwkkkk..",
  "..kwwwwwwwwwwk..",
  "..kwkkkkkkkwwk..",
  "..kwwwwwwwwwwk..",
  "..kwkkkkkkkkwk..",
  "..kwwwwwwwwwwk..",
  "..kwkkkkkkwwwk..",
  "..kwwwwwwwwwwk..",
  "..kwmmmmmmmwwk..",
  "..kwwwwwwwwwwk..",
  "..kkkkkkkkkkkk..",
];
// the MateffyOS pixel sun (same bands as the hero's StartIcon)
const SUNPIX = [
  "....YYYYYYYY....",
  "..yyyyyyyyyyyy..",
  "..yyyyyyyyyyyy..",
  ".oooooooooooooo.",
  ".oooooooooooooo.",
  "................",
  ".mmmmmmmmmmmmmm.",
  "................",
  "..rrrrrrrrrrrr..",
  "................",
  "....pppppppp....",
];
const SUN_COLORS = { Y: "#fffaaa", y: "#ffd36b", o: "#ff9e6d", m: "#f0486c", r: "#d4418e", p: "#9d4edd" };

const Pixels: React.FC<{ art: string[]; size: number; className?: string; colors?: Record<string, string> }> = ({
  art,
  size,
  className,
  colors = PIX,
}) => {
  const w = art[0].length;
  const h = art.length;
  const runs: React.ReactNode[] = [];
  art.forEach((row, y) => {
    let x = 0;
    while (x < w) {
      const ch = row[x];
      let n = 1;
      while (row[x + n] === ch) n++;
      if (colors[ch]) runs.push(<rect key={`${x}-${y}`} x={x} y={y} width={n} height={1} fill={colors[ch]} />);
      x += n;
    }
  });
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={size} height={(size * h) / w} shapeRendering="crispEdges" aria-hidden className={className}>
      {runs}
    </svg>
  );
};

// ── Component ───────────────────────────────────────────────────────────────

export interface RetroMacProps {
  isExiting?: boolean;
  isReturning?: boolean;
  onStartOS?: () => void;
  onProjects?: () => void;
  /**
   * Render into plain HTML (a div at the stage's scene position, for a parent
   * that maps scene units with a CSS transform) instead of an SVG
   * foreignObject. Safari places animated HTML inside a foreignObject without
   * the SVG's scaling, which tore the computer apart.
   */
  html?: boolean;
}

export const RetroMac: React.FC<RetroMacProps> = ({ isExiting = false, isReturning = false, onStartOS, onProjects, html = false }) => {
  const [dialogOpen, setDialogOpen] = useState(true);

  // Remount (and replay the entrance) when the scene switches to its short
  // "returning" timing, but never while leaving, so the exit can play out.
  const keyRef = useRef("i");
  if (!isExiting) keyRef.current = isReturning ? "r" : "i";
  const base = isReturning ? 1.3 : 5.2;
  const state = isExiting ? "gone" : "shown";

  const deskV: Variants = {
    hidden: { y: 150, opacity: 0 },
    shown: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 140, damping: 20, delay: base } },
    gone: { y: 120, opacity: 0, transition: { type: "tween", duration: 0.35, ease: "easeIn", delay: 0.05 } },
  };
  const macV: Variants = {
    hidden: { y: -90, opacity: 0, scaleX: 0.92, scaleY: 1.08 },
    shown: {
      y: [-90, 0, 0],
      opacity: [0, 1, 1],
      scaleX: [0.92, 1.07, 1],
      scaleY: [1.08, 0.92, 1],
      transition: { delay: base + 0.4, duration: 0.6, times: [0, 0.42, 1], ease: ["easeIn", [0.2, 1.8, 0.4, 1]] },
    },
    gone: { y: 80, opacity: 0, transition: { type: "tween", duration: 0.25, ease: "easeIn" } },
  };
  const shadowV: Variants = {
    hidden: { opacity: 0 },
    shown: { opacity: 1, transition: { delay: base + 0.55, duration: 0.35, ease: "easeOut" } },
    gone: { opacity: 0, transition: { duration: 0.2 } },
  };
  // CRT power-on: a bright line that opens into the picture, then fades
  const flashV: Variants = {
    hidden: { opacity: 1, scaleX: 0, scaleY: 0.015 },
    shown: {
      opacity: [1, 1, 1, 0],
      scaleX: [0, 1, 1, 1],
      scaleY: [0.015, 0.015, 1, 1],
      transition: { delay: base + 1.05, duration: 0.7, times: [0, 0.25, 0.55, 1], ease: "easeOut" },
    },
    gone: { opacity: 0, transition: { duration: 0 } },
  };
  const tubeV: Variants = {
    hidden: { opacity: 0 },
    shown: { opacity: 1, transition: { delay: base + 1.2, duration: 0.45 } },
    gone: { opacity: 0, transition: { duration: 0.15 } },
  };

  const origin = `${f2(CONTACT[0] - O[0])}px ${f2(CONTACT[1] - O[1])}px`;

  return (
    <Stage html={html}>
      <motion.div
        key={keyRef.current}
        className="retro-mac"
        initial="hidden"
        animate={state}
        inert={isExiting}
        style={{ width: STAGE.w, height: STAGE.h }}
      >
        {/* ── Desk ─────────────────────────────────────────────── */}
        <motion.svg className="rm-layer" variants={deskV} width={STAGE.w} height={STAGE.h} viewBox={VIEWBOX} aria-hidden>
          <defs>
            <linearGradient id="rm-desk-top" gradientUnits="userSpaceOnUse" x1="0" y1={desk.backY} x2="0" y2={desk.frontY}>
              <stop offset="0" stopColor="#f6c6c9" />
              <stop offset="0.35" stopColor="#efd3dc" />
              <stop offset="1" stopColor="#e4d6ea" />
            </linearGradient>
            <linearGradient id="rm-desk-sheen" gradientUnits="userSpaceOnUse" x1="760" y1="0" x2="1200" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.35" stopColor="#fff" stopOpacity="0.22" />
              <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="rm-desk-front" gradientUnits="userSpaceOnUse" x1="0" y1={desk.frontY} x2="0" y2={desk.frontBottom}>
              <stop offset="0" stopColor="#3a2458" />
              <stop offset="1" stopColor="#1a0f2c" />
            </linearGradient>
            <linearGradient id="rm-chrome" gradientUnits="userSpaceOnUse" x1="0" y1={desk.frontY - 1} x2="0" y2={desk.frontY + 6}>
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.45" stopColor="#c9c2d8" />
              <stop offset="0.6" stopColor="#6f6390" />
              <stop offset="1" stopColor="#e9d8ff" />
            </linearGradient>
            {desk.legs.map((l, i) => (
              <linearGradient key={i} id={`rm-leg-${i}`} gradientUnits="userSpaceOnUse" x1={l.x0} y1="0" x2={l.x1} y2="0">
                <stop offset="0" stopColor="#4c3f6b" />
                <stop offset="0.3" stopColor="#f4efff" />
                <stop offset="0.45" stopColor="#b7add0" />
                <stop offset="0.8" stopColor="#3b2d58" />
                <stop offset="1" stopColor="#8f80b4" />
              </linearGradient>
            ))}
          </defs>
          {desk.legs.map((l, i) => (
            <path key={i} d={l.d} fill={`url(#rm-leg-${i})`} />
          ))}
          <path d={desk.top} fill="url(#rm-desk-top)" />
          <g>
            {desk.confetti.map((c, i) => (
              <path key={i} d={c.d} fill={c.fill} />
            ))}
          </g>
          <path d={desk.top} fill="url(#rm-desk-sheen)" />
          <path d={desk.end} fill="#2a1a40" />
          <path d={desk.stripeEnd} fill="#b83a7c" />
          <path d={desk.endChrome} fill="#d8cdea" />
          <path d={desk.front} fill="url(#rm-desk-front)" />
          <path d={desk.stripe} fill="#ff5fa2" />
          <path d={desk.nosing} fill="url(#rm-chrome)" />
        </motion.svg>

        {/* ── Shadows on the desk ─────────────────────────────── */}
        <motion.svg className="rm-layer" variants={shadowV} width={STAGE.w} height={STAGE.h} viewBox={VIEWBOX} aria-hidden>
          <defs>
            <linearGradient
              id="rm-cast"
              gradientUnits="userSpaceOnUse"
              x1={details.shadowFrom[0]}
              y1={details.shadowFrom[1]}
              x2={details.shadowTo[0]}
              y2={details.shadowTo[1]}
            >
              <stop offset="0" stopColor="#3b1d4f" stopOpacity="0.38" />
              <stop offset="1" stopColor="#3b1d4f" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={details.cast} fill="url(#rm-cast)" />
          {/* soft contact shadow: stacked rings instead of a blur filter */}
          {details.shadowRings.map((d, i) => (
            <path key={i} d={d} fill="#2b1340" opacity={[0.025, 0.035, 0.045, 0.06, 0.08, 0.14, 0.3][i]} />
          ))}
        </motion.svg>

        {/* ── The computer ────────────────────────────────────── */}
        <motion.div className="rm-layer rm-mac" variants={macV} style={{ transformOrigin: origin }}>
          <svg width={STAGE.w} height={STAGE.h} viewBox={VIEWBOX} aria-hidden className="rm-layer">
            <defs>
              {GRAD_DEFS.map((g) => (
                <linearGradient key={g.id} id={g.id} gradientUnits="userSpaceOnUse" x1={g.from[0]} y1={g.from[1]} x2={g.to[0]} y2={g.to[1]}>
                  {g.stops.map(([o, c]) => (
                    <stop key={o} offset={o} stopColor={c} />
                  ))}
                </linearGradient>
              ))}
              <linearGradient id="rm-front" gradientUnits="userSpaceOnUse" x1="0" y1={MAC_TOP[1]} x2="0" y2={CONTACT[1]}>
                <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
                <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
                <stop offset="1" stopColor="#5a3a2a" stopOpacity="0.1" />
              </linearGradient>
              <linearGradient id="rm-side" gradientUnits="userSpaceOnUse" x1={sideP(0, M.H / 2)[0]} y1="0" x2={sideP(M.D, M.H / 2)[0]} y2="0">
                <stop offset="0" stopColor="#3a2140" stopOpacity="0.08" />
                <stop offset="0.75" stopColor="#ff9a6a" stopOpacity="0.1" />
                <stop offset="1" stopColor="#ffb27a" stopOpacity="0.35" />
              </linearGradient>
              <linearGradient id="rm-front-x" gradientUnits="userSpaceOnUse" x1={fp(0, 20)[0]} y1="0" x2={fp(M.W, 20)[0]} y2="0">
                <stop offset="0" stopColor="#fffdf4" stopOpacity="0.22" />
                <stop offset="0.12" stopColor="#fffdf4" stopOpacity="0.06" />
                <stop offset="0.7" stopColor="#4a3424" stopOpacity="0" />
                <stop offset="1" stopColor="#4a3424" stopOpacity="0.12" />
              </linearGradient>
              <linearGradient id="rm-bounce-side" gradientUnits="userSpaceOnUse" x1="0" y1={sideP(1.25, M.foot)[1]} x2="0" y2={sideP(1.25, M.foot + 9)[1]}>
                <stop offset="0" stopColor="#ff8fb8" stopOpacity="0.2" />
                <stop offset="1" stopColor="#ff8fb8" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="rm-bounce-front" gradientUnits="userSpaceOnUse" x1="0" y1={CONTACT[1]} x2="0" y2={fp(0, M.foot + 7)[1]}>
                <stop offset="0" stopColor="#ff9fc4" stopOpacity="0.16" />
                <stop offset="1" stopColor="#ff9fc4" stopOpacity="0" />
              </linearGradient>
            </defs>

            {macShapes.foot.map((s, i) => (
              <path key={`f${i}`} d={s.d} fill={s.fill} />
            ))}
            {macShapes.body.map((s, i) => (
              <path key={`b${i}`} d={s.d} fill={s.fill} />
            ))}
            <path d={fpath([1.25, M.foot + 1.1, M.W - 1.25, M.H - 1.1])} fill="url(#rm-front)" />
            <path d={fpath([1.25, M.foot + 1.1, M.W - 1.25, M.H - 1.1])} fill="url(#rm-front-x)" />
            <path
              d={path([sideP(1.25, M.foot + 1.1), sideP(M.D - 1.25, M.foot + 1.1), sideP(M.D - 1.25, M.H - 1.1), sideP(1.25, M.H - 1.1)])}
              fill="url(#rm-side)"
            />
            {/* reflected light from the pink desk on the lower faces */}
            <path
              d={path([sideP(1.25, M.foot + 0.2), sideP(M.D - 1.25, M.foot + 0.2), sideP(M.D - 1.25, M.foot + 9), sideP(1.25, M.foot + 9)])}
              fill="url(#rm-bounce-side)"
            />
            <path d={fpath([1.25, M.foot + 0.2, M.W - 1.25, M.foot + 7])} fill="url(#rm-bounce-front)" />
            <path d={details.footGap} fill="#2a1c22" opacity="0.55" />

            {/* side seam + vents */}
            <path d={details.seam} fill="#fff6e4" opacity="0.5" />
            <line
              x1={details.seamLine[0][0]}
              y1={details.seamLine[0][1]}
              x2={details.seamLine[1][0]}
              y2={details.seamLine[1][1]}
              stroke="#6d5d4a"
              strokeWidth="0.7"
            />
            {details.vents.map((d, i) => (
              <path key={i} d={d} fill="#3b2c2a" opacity="0.85" />
            ))}

            {/* screen recess + dark CRT glass behind the picture */}
            {recess.map((w, i) => (
              <path key={i} d={w.d} fill={w.fill} />
            ))}
            <path d={path(glassQuad)} fill="#17121c" />
            <path d={path([fp(SCR.x0, SCR.y0), fp(SCR.x1, SCR.y0), fp(SCR.x1 + 0.12, SCR.y0 - 0.16), fp(SCR.x0 - 0.12, SCR.y0 - 0.16)])} fill="#fffaf0" opacity="0.7" />
            <path d={path([fp(SCR.x0, SCR.y1), fp(SCR.x1, SCR.y1), fp(SCR.x1 + 0.1, SCR.y1 + 0.14), fp(SCR.x0 - 0.1, SCR.y1 + 0.14)])} fill="#6d5b45" opacity="0.45" />

            {/* chin: badge, wordmark, floppy drive, power light */}
            <g transform={frontAffine(2.7, 12.4)}>
              <g transform="scale(1.25)">
                <Pixels art={SUNPIX} size={16} colors={SUN_COLORS} />
              </g>
            </g>
            <text transform={frontAffine(5.5, 11.42)} fontFamily="'Jetbrains Mono', ui-monospace, monospace" fontWeight="700" fontSize="9" letterSpacing="2" fill="#fffaf0" opacity="0.7">
              MATEFFY
            </text>
            <text transform={frontAffine(5.5, 11.45)} fontFamily="'Jetbrains Mono', ui-monospace, monospace" fontWeight="700" fontSize="9" letterSpacing="2" fill="#a2927a">
              MATEFFY
            </text>
            <path d={details.bay} fill={hex(lit([212, 199, 168], FRONT_N, { amb: 0.5 }))} />
            <path d={details.bayLip} fill="#fff8ea" opacity="0.6" />
            <path d={details.slot} fill="#2a1d22" />
            <path d={details.slotLip} fill="#000" opacity="0.5" />
            <path d={details.eject} fill={hex(lit([170, 158, 132], FRONT_N))} />
            <ellipse cx={details.led[0]} cy={details.led[1]} rx="2.1" ry="1.9" fill="#5a4a3a" />
            <ellipse cx={details.led[0]} cy={details.led[1]} rx="1.4" ry="1.3" fill="#7dff9a" />
            <ellipse cx={details.led[0] - 0.4} cy={details.led[1] - 0.4} rx="0.5" ry="0.45" fill="#eaffef" />
          </svg>

          {/* ── CRT: a live mini MateffyOS ───────────────────── */}
          <div className="rm-glass" style={{ width: GLASS_PX.w, height: GLASS_PX.h, transform: GLASS_MATRIX }}>
            <div className="rm-tube">
              <motion.div className="rm-desktop" variants={tubeV}>
                {/* drawn while idle: the screen only lights up ~6 s into the intro */}
                <PixelCanvas eager={false} />
                <div className="rm-menubar">
                  <Pixels art={SUNPIX} size={11} colors={SUN_COLORS} />
                  <span className="rm-menubar-title">MateffyOS</span>
                </div>
                <div className="rm-icons">
                  <button type="button" className="rm-icon" onClick={onProjects} aria-label="Open projects">
                    <Pixels art={FOLDER} size={20} />
                    <span>Projects</span>
                  </button>
                  <button type="button" className="rm-icon" onClick={onStartOS} aria-label="About me (start MateffyOS)">
                    <Pixels art={DOC} size={20} />
                    <span>About</span>
                  </button>
                </div>
                {dialogOpen ? (
                  <div className="rm-win" role="dialog" aria-label="Start MateffyOS">
                    <div className="rm-title">
                      <span>Welcome</span>
                      <button type="button" className="rm-cap" onClick={() => setDialogOpen(false)} aria-label="Close dialog">
                        <svg viewBox="0 0 7 7" width="6" height="6" aria-hidden shapeRendering="crispEdges">
                          <path d="M0 0h2v1h1v1h1V1h1V0h2v2H6v1H5v1h1v1h1v2H5V6H4V5H3v1H2v1H0V5h1V4h1V3H1V2H0z" fill="#1e1433" />
                        </svg>
                      </button>
                    </div>
                    <div className="rm-body">
                      <Pixels art={SUNPIX} size={20} colors={SUN_COLORS} className="rm-body-icon" />
                      <p>
                        Start
                        <br />
                        MateffyOS?
                      </p>
                    </div>
                    <div className="rm-btns">
                      <button type="button" className="rm-btn rm-btn-default" onClick={onStartOS}>
                        Start
                      </button>
                      <button type="button" className="rm-btn" onClick={() => setDialogOpen(false)}>
                        Later
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="rm-btn rm-start-again" onClick={onStartOS}>
                    <Pixels art={SUNPIX} size={10} colors={SUN_COLORS} />
                    Start
                  </button>
                )}
              </motion.div>
              <motion.div className="rm-flash" variants={flashV} aria-hidden />
            </div>
          </div>

          {/* ── Sticky note on the chin → projects ───────────── */}
          <button
            type="button"
            className="rm-note"
            onClick={onProjects}
            aria-label="See projects"
            style={{ width: NOTE_PX.w, height: NOTE_PX.h, transform: NOTE_MATRIX }}
          >
            <span className="rm-note-text">
              my
              <br />
              projects →
            </span>
          </button>
        </motion.div>
      </motion.div>
    </Stage>
  );
};

const Stage: React.FC<{ html: boolean; children: React.ReactNode }> = ({ html, children }) =>
  html ? (
    <div style={{ position: "absolute", left: STAGE.x, top: STAGE.y, width: STAGE.w, height: STAGE.h }}>{children}</div>
  ) : (
    <foreignObject x={STAGE.x} y={STAGE.y} width={STAGE.w} height={STAGE.h} style={{ overflow: "visible" }}>
      {children}
    </foreignObject>
  );
