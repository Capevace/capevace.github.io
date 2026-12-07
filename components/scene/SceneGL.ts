// WebGL renderer for the home scene.
//
// The scene used to be stacked SVG/HTML layers under one full-screen SVG
// displacement filter (the CRT bulge). Browsers re-run such a filter on the
// CPU for every frame in which anything underneath moves, and the grid moves
// all the time: ~7 fps on phones. Here the same layers are drawn into an
// offscreen framebuffer and the CRT bulge, colour fringing and saturation are
// one GPU pass at the end.
//
// Vector layers are the original SVG markup rasterized by the browser
// (layers.ts); everything else reproduces the original CSS exactly: the grid
// lines' box-shadow glow, the server pictures' brightness, the Ferrari's CSS
// filter chain and drop shadows, and the CRT filter's maths.

import {
  COLORS,
  FERRARI_BOX,
  FERRARI_FRAME,
  GRID,
  PALMS,
  SCENE_H,
  SCENE_W,
  SERVERS_LEFT,
  SERVERS_RIGHT,
  SERVER_BOX,
  SERVER_ORIGIN,
  SUN,
  gridLine,
  haloPulse,
  sliceMapping,
} from "./geometry";
import {
  FLOOR_RECT,
  MOUNTAINS_LEFT_RECT,
  MOUNTAINS_RIGHT_RECT,
  SUN_RECT,
  bulgeMapData,
  floorSvg,
  haloSvg,
  mountainsLeftSvg,
  mountainsRightSvg,
  palmFillBox,
  palmRect,
  palmSvg,
  rasterize,
  serverBackingCanvas,
  sunSvg,
  type Rect,
} from "./layers";

// ── Frame state (read from the animation driver every frame) ────────────────

export interface ServerState {
  box: { x: number; y: number; scale: number; opacity: number };
  img: { x: number; y: number; scale: number; scaleX: number; opacity: number };
}
export interface SceneState {
  /** ambient clock (ms): grid lines, sun pulse, palm sway */
  t: number;
  halo: { y: number; opacity: number; blur: number };
  sun: { y: number; opacity: number; blur: number };
  mountainsLeft: { x: number; y: number; opacity: number };
  mountainsRight: { x: number; y: number; opacity: number };
  floor: { opacity: number };
  lines: { opacity: number };
  palms: { y: number; rotate: number; opacity: number; sway: number }[];
  serversLeft: ServerState[];
  serversRight: ServerState[];
  ferrari: { x: number; y: number; scale: number; opacity: number };
}

// ── 2D affine helpers: [a, b, c, d, e, f] maps (x, y) → (a x + c y + e, b x + d y + f)

type M = [number, number, number, number, number, number];
const mul = (m: M, n: M): M => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
const T = (x: number, y: number): M => [1, 0, 0, 1, x, y];
const Sc = (x: number, y = x): M => [x, 0, 0, y, 0, 0];
const R = (deg: number): M => {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [c, s, -s, c, 0, 0];
};
const about = (o: { x: number; y: number }, m: M): M => mul(T(o.x, o.y), mul(m, T(-o.x, -o.y)));
const chain = (...ms: M[]) => ms.reduce((acc, m) => mul(acc, m));
const mat3 = (m: M) => new Float32Array([m[0], m[1], 0, m[2], m[3], 0, m[4], m[5], 1]);

// ── Shaders ─────────────────────────────────────────────────────────────────

const VS = `#version 300 es
in vec2 a;
uniform mat3 u_m;
uniform vec2 u_res;
uniform vec4 u_uv;
out vec2 v_uv;
void main() {
  vec3 p = u_m * vec3(a, 1.0);
  vec2 c = p.xy / u_res * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
  v_uv = mix(u_uv.xy, u_uv.zw, a);
}`;

const FS_TEX = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_t;
uniform float u_op;
uniform float u_bright;
uniform float u_bias;
out vec4 o;
void main() {
  vec4 c = texture(u_t, v_uv, u_bias);
  // CSS brightness() on unpremultiplied colour, clamped
  c.rgb = min(c.rgb * u_bright, vec3(c.a));
  o = c * u_op;
}`;

const FS_SKY = `#version 300 es
precision highp float;
uniform vec2 u_res;
uniform float u_y0;
uniform float u_k;
uniform vec3 u_c0, u_c1, u_c2;
out vec4 o;
void main() {
  float y = (u_res.y - gl_FragCoord.y - u_y0) / u_k / ${SCENE_H.toFixed(1)};
  vec3 c = y < 0.6 ? mix(u_c0, u_c1, clamp(y / 0.6, 0.0, 1.0)) : mix(u_c1, u_c2, clamp((y - 0.6) / 0.4, 0.0, 1.0));
  o = vec4(c, 1.0);
}`;

// The moving horizontal grid lines: each was a div of height S, scaled by
// scaleY(w), with box-shadow 0 0 4px 1px rgba(255,122,224,.7) (σ = 2 px).
const FS_LINES = `#version 300 es
precision highp float;
uniform vec2 u_res;
uniform float u_y[${GRID.linesH}];
uniform float u_w[${GRID.linesH}];
uniform float u_a[${GRID.linesH}];
uniform float u_h;
uniform float u_dpr;
uniform float u_op;
out vec4 o;
float erf_(float x) {
  float s = sign(x);
  x = abs(x);
  float t = 1.0 / (1.0 + 0.3275911 * x);
  float y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-x * x);
  return s * y;
}
void main() {
  float y = u_res.y - gl_FragCoord.y;
  float inv = 1.0;
  float sig = 2.0 * u_dpr * 1.41421356;
  float h1 = u_h + u_dpr;
  for (int i = 0; i < ${GRID.linesH}; i++) {
    float w = u_w[i];
    float u = (y - u_y[i]) / w;
    float sh = 0.35 * (erf_((u + h1) / sig) - erf_((u - h1) / sig));
    float top = (y - 0.5 - u_y[i]) / w;
    float bot = (y + 0.5 - u_y[i]) / w;
    float cov = clamp((min(bot, u_h) - max(top, -u_h)) * w, 0.0, 1.0);
    inv *= 1.0 - (cov + (1.0 - cov) * sh) * u_a[i];
  }
  float A = (1.0 - inv) * u_op;
  o = vec4(vec3(1.0, 122.0 / 255.0, 224.0 / 255.0) * A, A);
}`;

const FS_BLUR = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_t;
uniform vec2 u_dir;
uniform float u_sigma;
uniform float u_lod;
out vec4 o;
void main() {
  if (u_sigma < 0.05) { o = textureLod(u_t, v_uv, u_lod); return; }
  int r = int(ceil(u_sigma * 3.0));
  vec4 acc = vec4(0.0);
  float ws = 0.0;
  for (int i = -r; i <= r; i++) {
    float w = exp(-0.5 * float(i * i) / (u_sigma * u_sigma));
    acc += textureLod(u_t, v_uv + u_dir * float(i), u_lod) * w;
    ws += w;
  }
  o = acc / ws;
}`;

// Ferrari: stacked video (colour on top, alpha below), cropped like
// object-fit: cover, through the CSS filter chain
// saturate(.92) sepia(.18) hue-rotate(-8deg) contrast(1.18) brightness(.92).
const FS_FERRARI = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_v;
out vec4 o;
uniform mat3 u_f;
void main() {
  // keep the colour half's samples out of the alpha half (and back)
  vec2 uv = clamp(v_uv, vec2(0.0, 1.0 / ${FERRARI_FRAME.h}.0), vec2(1.0, 1.0 - 1.0 / ${FERRARI_FRAME.h}.0));
  vec3 c = texture(u_v, vec2(uv.x, uv.y * 0.5)).rgb;
  float a = texture(u_v, vec2(uv.x, uv.y * 0.5 + 0.5)).r;
  if (v_uv.x < 0.0 || v_uv.x > 1.0 || v_uv.y < 0.0 || v_uv.y > 1.0) a = 0.0;
  c = clamp(u_f * c, 0.0, 1.0);
  c = clamp((c - 0.5) * 1.18 + 0.5, 0.0, 1.0);
  c = clamp(c * 0.92, 0.0, 1.0);
  o = vec4(c * a, a);
}`;

// out = src over (colour × blurred alpha, shifted)
const FS_SHADOW = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_src;
uniform sampler2D u_blur;
uniform vec2 u_off;
uniform vec4 u_col;
out vec4 o;
void main() {
  vec4 s = texture(u_src, v_uv);
  float a = texture(u_blur, v_uv - u_off).a * u_col.a;
  o = s + (1.0 - s.a) * vec4(u_col.rgb * a, a);
}`;

// The CRT: feDisplacementMap with the bulge map (red a bit more, blue a bit
// less: colour fringes), then saturate(1.18). Same maths as Crt.tsx's filter.
const FS_CRT = `#version 300 es
precision highp float;
uniform sampler2D u_scene;
uniform sampler2D u_map;
uniform vec2 u_res;
uniform vec2 u_k;
out vec4 o;
void main() {
  vec2 uvS = gl_FragCoord.xy / u_res;
  vec2 uvD = vec2(uvS.x, 1.0 - uvS.y);
  vec2 d = (texture(u_map, uvD).rg - 0.5) * u_k;
  d.y = -d.y;
  float r = texture(u_scene, uvS + d * 1.09).r;
  float g = texture(u_scene, uvS + d).g;
  float b = texture(u_scene, uvS + d * 0.91).b;
  const float s = 1.18;
  mat3 sat = mat3(
    0.213 + 0.787 * s, 0.213 - 0.213 * s, 0.213 - 0.213 * s,
    0.715 - 0.715 * s, 0.715 + 0.285 * s, 0.715 - 0.715 * s,
    0.072 - 0.072 * s, 0.072 - 0.072 * s, 0.072 + 0.928 * s);
  o = vec4(clamp(sat * vec3(r, g, b), 0.0, 1.0), 1.0);
}`;

/** CSS filter colour matrices (Filter Effects spec), composed in order */
function ferrariMatrix() {
  const s = 0.92;
  const sat = [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s];
  const a = 1 - 0.18;
  const sep = [0.393 + 0.607 * a, 0.769 - 0.769 * a, 0.189 - 0.189 * a, 0.349 - 0.349 * a, 0.686 + 0.314 * a, 0.168 - 0.168 * a, 0.272 - 0.272 * a, 0.534 - 0.534 * a, 0.131 + 0.869 * a];
  const th = (-8 * Math.PI) / 180;
  const c = Math.cos(th);
  const n = Math.sin(th);
  const hue = [
    0.213 + c * 0.787 - n * 0.213, 0.715 - c * 0.715 - n * 0.715, 0.072 - c * 0.072 + n * 0.928,
    0.213 - c * 0.213 + n * 0.143, 0.715 + c * 0.285 + n * 0.14, 0.072 - c * 0.072 - n * 0.283,
    0.213 - c * 0.213 - n * 0.787, 0.715 - c * 0.715 + n * 0.715, 0.072 + c * 0.928 + n * 0.072,
  ];
  // row-major 3×3 product (applied right to left: hue · sep · sat)
  const m3 = (x: number[], y: number[]) =>
    Array.from({ length: 9 }, (_, i) => {
      const r = Math.floor(i / 3);
      const k = i % 3;
      return x[r * 3] * y[k] + x[r * 3 + 1] * y[3 + k] + x[r * 3 + 2] * y[6 + k];
    });
  // The filters clamp in between, but these matrices keep in-gamut colours
  // in gamut closely enough; one matrix, transposed for GLSL (column-major)
  const m = m3(hue, m3(sep, sat));
  return new Float32Array([m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
}

const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// ── GL plumbing ─────────────────────────────────────────────────────────────

type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null>; shaders?: WebGLShader[] };
/** sharp: pick the larger mip level (like Chrome scaling an <img>), not a blend */
type Tex = { t: WebGLTexture; w: number; h: number; sharp?: boolean };
type Target = Tex & { fb: WebGLFramebuffer };
type Layer = { tex: Tex; rect: Rect };

export class SceneGL {
  readonly gl: WebGL2RenderingContext;
  private progs: Record<string, Prog> = {};
  private vao: WebGLVertexArrayObject;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private scene: Target | null = null;
  private map: Tex;
  private layers: Partial<Record<string, Layer>> = {};
  private palms: (Layer & { origin: { x: number; y: number } })[] = [];
  private blurred: Partial<Record<"halo" | "sun", { blur: number; out: Target; tmp: Target; lod: number }>> = {};
  private serverTex: Tex | null = null;
  private backingTex: Tex | null = null;
  private videoTex: Tex | null = null;
  private ferrari: { a: Target; b: Target; c: Target; out: Target; k: number; pad: number; dirty: boolean } | null = null;
  private fMatrix = ferrariMatrix();
  private gen = 0;
  /**
   * WebGL drawn on the CPU (SwiftShader, llvmpipe…: no GPU, or a blocklisted
   * one). The caller then renders at 1× pixel density and 30 fps.
   */
  get software() {
    const gl = this.gl;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const r = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(r);
  }

  /** CRT displacement scale in uv units per (map − 0.5), x and y */
  crtK: [number, number] = [0.12, 0.12];

  constructor(private canvas: HTMLCanvasElement) {
    const t0 = performance.now();
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 unavailable");
    this.gl = gl;
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const fs: Record<string, string> = { tex: FS_TEX, sky: FS_SKY, lines: FS_LINES, blur: FS_BLUR, ferrari: FS_FERRARI, shadow: FS_SHADOW, crt: FS_CRT };
    // Compile everything first and look at the results later (compiled()),
    // so the driver can work in parallel instead of blocking the page.
    this.parallel = gl.getExtension("KHR_parallel_shader_compile");
    for (const [name, src] of Object.entries(fs)) this.progs[name] = this.program(VS, src);
    const { data, size } = bulgeMapData();
    this.map = this.texture(size, size, data, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    performance.measure("scene:gl-init", { start: t0 });
  }

  private parallel: unknown = null;
  private linked = false;

  private program(vs: string, fs: string): Prog {
    const gl = this.gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const p = gl.createProgram()!;
    const v = sh(gl.VERTEX_SHADER, vs);
    const f = sh(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    return { p, u: {}, shaders: [v, f] };
  }

  /** Resolves once every program is linked (without blocking where the driver can compile in parallel) */
  async compiled() {
    const gl = this.gl;
    const COMPLETION_STATUS_KHR = 0x91b1;
    if (this.parallel) {
      while (!Object.values(this.progs).every((p) => gl.getProgramParameter(p.p, COMPLETION_STATUS_KHR))) {
        await new Promise((r) => setTimeout(r, 16));
      }
    }
    for (const prog of Object.values(this.progs)) {
      const p = prog.p;
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const logs = (prog.shaders ?? []).map((s) => gl.getShaderInfoLog(s)).join("\n");
        throw new Error((gl.getProgramInfoLog(p) ?? "link failed") + "\n" + logs);
      }
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(p, i)!.name.replace(/\[0\]$/, "");
        prog.u[name] = gl.getUniformLocation(p, name);
      }
    }
    this.linked = true;
  }

  private texture(w: number, h: number, data: ArrayBufferView | null, mip: boolean, src?: TexImageSource): Tex {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { t, w, h };
  }

  private target(w: number, h: number, mip = false): Target {
    const gl = this.gl;
    const tex = this.texture(Math.max(1, w), Math.max(1, h), null, false);
    if (mip) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.t, 0);
    return { ...tex, w: Math.max(1, w), h: Math.max(1, h), fb };
  }

  private free(x: Tex | Target | null | undefined) {
    if (!x) return;
    this.gl.deleteTexture(x.t);
    if ("fb" in x) this.gl.deleteFramebuffer(x.fb);
  }

  private maxTex() {
    return Math.min(8192, this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number);
  }

  // ── setup ────────────────────────────────────────────────────────────────

  /** Load the pictures (once) */
  async loadImages(serverUrl: string) {
    const img = new Image();
    img.src = serverUrl;
    await img.decode();
    // 2 px transparent border so the picture's edges are antialiased like an <img>
    const c = document.createElement("canvas");
    c.width = SERVER_BOX.w + 4;
    c.height = SERVER_BOX.h + 4;
    c.getContext("2d")!.drawImage(img, 2, 2, SERVER_BOX.w, SERVER_BOX.h);
    this.serverTex = this.sharpen(this.texture(c.width, c.height, null, true, c));
    const b = serverBackingCanvas(1);
    const bp = document.createElement("canvas");
    bp.width = b.width + 4;
    bp.height = b.height + 4;
    bp.getContext("2d")!.drawImage(b, 2, 2);
    this.backingTex = this.sharpen(this.texture(bp.width, bp.height, null, true, bp));
  }

  /** Mip level floor(log2(1/scale)) with bilinear filtering, as Chrome draws scaled images */
  private sharpen(t: Tex): Tex {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, t.t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
    return { ...t, sharp: true };
  }

  /** Size the canvas and (re)rasterize the vector layers for this resolution */
  async resize(w: number, h: number, dpr: number) {
    const gl = this.gl;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    this.canvas.width = pw;
    this.canvas.height = ph;
    this.free(this.scene);
    this.scene = this.target(pw, ph);
    const gen = ++this.gen;
    const { s } = sliceMapping(w, h);
    const max = this.maxTex();
    const kFor = (r: Rect, k: number) => Math.min(k, (max - 2) / r.w, (max - 2) / r.h);
    const K = s * dpr;
    const jobs: [string, string, Rect, number][] = [
      ["halo", haloSvg(), SUN_RECT, K / 2],
      ["sun", sunSvg(), SUN_RECT, K / 2],
      ["mountainsLeft", mountainsLeftSvg(), MOUNTAINS_LEFT_RECT, K],
      ["mountainsRight", mountainsRightSvg(), MOUNTAINS_RIGHT_RECT, K],
      ["floor", floorSvg(), this.visible(FLOOR_RECT), K],
    ];
    const done = await Promise.all(jobs.map(([name, svg, rect, k]) => rasterize(svg, rect, kFor(rect, k), name)));
    const palms = await Promise.all(PALMS.map((p) => rasterize(palmSvg(p), palmRect(p), kFor(palmRect(p), K))));
    if (gen !== this.gen) return;
    const t0 = performance.now();
    jobs.forEach(([name], i) => {
      this.free(this.layers[name]?.tex);
      const { canvas, rect } = done[i];
      this.layers[name] = { tex: this.texture(canvas.width, canvas.height, null, true, canvas), rect };
    });
    this.palms.forEach((p) => this.free(p.tex));
    this.palms = palms.map(({ canvas, rect }, i) => {
      const fb = palmFillBox(PALMS[i]);
      // framer-motion: transform-origin "x px y px" measured from the fill-box corner
      return { tex: this.texture(canvas.width, canvas.height, null, true, canvas), rect, origin: { x: fb.x + PALMS[i].x, y: fb.y + PALMS[i].y } };
    });
    for (const k of ["halo", "sun"] as const) {
      const b = this.blurred[k];
      if (b) {
        this.free(b.out);
        this.free(b.tmp);
      }
      delete this.blurred[k];
    }
    if (this.ferrari) {
      for (const t of [this.ferrari.a, this.ferrari.b, this.ferrari.c, this.ferrari.out]) this.free(t);
      this.ferrari = null;
    }
    gl.viewport(0, 0, pw, ph);
    performance.measure("scene:upload", { start: t0 });
  }

  /** The part of a static scene rect that can be on screen */
  private visible(r: Rect): Rect {
    const { s, ox, oy } = sliceMapping(this.w, this.h);
    const x0 = Math.max(r.x, -ox / s - 2);
    const y0 = Math.max(r.y, -oy / s - 2);
    const x1 = Math.min(r.x + r.w, (this.w - ox) / s + 2);
    const y1 = Math.min(r.y + r.h, (this.h - oy) / s + 2);
    return { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
  }

  get ready() {
    return !!(this.linked && this.scene && this.layers.floor && this.serverTex && this.palms.length);
  }

  setVideo(video: HTMLVideoElement) {
    const gl = this.gl;
    if (video.readyState < 2) return;
    if (!this.videoTex) {
      this.videoTex = this.texture(video.videoWidth, video.videoHeight, null, false);
    }
    gl.bindTexture(gl.TEXTURE_2D, this.videoTex.t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (this.ferrari) this.ferrari.dirty = true;
  }

  // ── drawing ──────────────────────────────────────────────────────────────

  /** scene units → device px of the main framebuffer */
  private sceneToDevice(): M {
    const { s, ox, oy } = sliceMapping(this.w, this.h);
    return chain(Sc(this.dpr), T(ox, oy), Sc(s));
  }

  private use(name: string, res: [number, number]) {
    const gl = this.gl;
    const p = this.progs[name];
    gl.useProgram(p.p);
    gl.uniform2f(p.u.u_res, res[0], res[1]);
    return p.u;
  }

  /** Draw `tex` (whose uv rect covers `rect` in some space) through `m` into the bound target */
  private quad(tex: Tex, m: M, res: [number, number], opacity = 1, bright = 1, uv: [number, number, number, number] = [0, 0, 1, 1]) {
    if (opacity <= 0.001) return;
    const gl = this.gl;
    const u = this.use("tex", res);
    gl.uniformMatrix3fv(u.u_m, false, mat3(m));
    gl.uniform4f(u.u_uv, ...uv);
    gl.uniform1f(u.u_op, Math.min(1, opacity));
    gl.uniform1f(u.u_bright, bright);
    gl.uniform1f(u.u_bias, tex.sharp ? -0.5 : 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex.t);
    gl.uniform1i(u.u_t, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  private layerQuad(l: Layer, sceneM: M, opacity: number, res: [number, number]) {
    const unit = chain(T(l.rect.x, l.rect.y), Sc(l.rect.w, l.rect.h));
    this.quad(l.tex, chain(this.sceneToDevice(), sceneM, unit), res, opacity);
  }

  /** CSS blur(b) on the sun / halo group: σ = b scene units; blurred copy cached per value */
  private blurredLayer(name: "halo" | "sun", blur: number): Layer | null {
    const l = this.layers[name];
    if (!l) return null;
    const gl = this.gl;
    const k = l.tex.w / l.rect.w; // texels per scene unit
    const sigma = blur * k;
    const lod = Math.max(0, Math.min(4, Math.floor(Math.log2(Math.max(1, sigma / 5)))));
    let b = this.blurred[name];
    if (b && Math.abs(b.blur - blur) < 0.01) return { tex: b.out, rect: l.rect };
    const w = Math.max(1, l.tex.w >> lod);
    const h = Math.max(1, l.tex.h >> lod);
    if (!b || b.out.w !== w || b.out.h !== h) {
      if (b) {
        this.free(b.out);
        this.free(b.tmp);
      }
      b = { blur, lod, out: this.target(w, h), tmp: this.target(w, h) };
      this.blurred[name] = b;
    }
    b.blur = blur;
    b.lod = lod;
    gl.disable(gl.BLEND);
    gl.viewport(0, 0, w, h);
    const s = sigma / (1 << lod);
    const pass = (src: Tex, dst: Target, dir: [number, number], srcLod: number) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
      const u = this.use("blur", [w, h]);
      gl.uniformMatrix3fv(u.u_m, false, mat3(Sc(w, h)));
      gl.uniform4f(u.u_uv, 0, 0, 1, 1);
      gl.uniform2f(u.u_dir, dir[0], dir[1]);
      gl.uniform1f(u.u_sigma, s);
      gl.uniform1f(u.u_lod, srcLod);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src.t);
      gl.uniform1i(u.u_t, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    pass(l.tex, b.tmp, [1 / w, 0], lod);
    pass(b.tmp, b.out, [0, 1 / h], 0);
    gl.enable(gl.BLEND);
    return { tex: b.out, rect: l.rect };
  }

  /** The Ferrari element (local CSS px of its box) with its filters, cached until the frame changes */
  private ferrariLayer(): { tex: Tex; pad: number } | null {
    if (!this.videoTex) return null;
    const gl = this.gl;
    const { s } = sliceMapping(this.w, this.h);
    const k = Math.min(0.5 * s * this.dpr, 2); // texels per local px at its resting scale (0.5)
    const pad = 16; // room for the 8 px drop shadow and the glow
    const fw = Math.ceil((FERRARI_BOX.w + pad * 2) * k);
    const fh = Math.ceil((FERRARI_BOX.h + pad * 2) * k);
    if (!this.ferrari || this.ferrari.k !== k) {
      if (this.ferrari) for (const t of [this.ferrari.a, this.ferrari.b, this.ferrari.c, this.ferrari.out]) this.free(t);
      this.ferrari = { a: this.target(fw, fh), b: this.target(fw, fh), c: this.target(fw, fh), out: this.target(fw, fh, true), k, pad, dirty: true };
    }
    const f = this.ferrari;
    if (!f.dirty) return { tex: f.out, pad };
    f.dirty = false;
    const res: [number, number] = [fw, fh];
    gl.viewport(0, 0, fw, fh);
    gl.disable(gl.BLEND);
    // 1) video → box, cropped like object-fit: cover, colour filters
    const cover = Math.max(FERRARI_BOX.w / FERRARI_FRAME.w, FERRARI_BOX.h / FERRARI_FRAME.h);
    const vw = FERRARI_FRAME.w * cover;
    const vh = FERRARI_FRAME.h * cover;
    const u0 = -((FERRARI_BOX.w - vw) / 2) / vw;
    const v0 = -((FERRARI_BOX.h - vh) / 2) / vh;
    // the whole target, with uvs extended so the padding falls outside the frame
    const uvx = (x: number) => u0 + (x - pad) / vw;
    const uvy = (y: number) => v0 + (y - pad) / vh;
    const W = FERRARI_BOX.w + pad * 2;
    const H = FERRARI_BOX.h + pad * 2;
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.a.fb);
    let u = this.use("ferrari", res);
    gl.uniformMatrix3fv(u.u_m, false, mat3(Sc(fw, fh)));
    gl.uniform4f(u.u_uv, uvx(0), uvy(0), uvx(W), uvy(H));
    gl.uniformMatrix3fv(u.u_f, false, this.fMatrix);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.videoTex.t);
    gl.uniform1i(u.u_v, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // 2) drop-shadow(0 0 5px rgba(255,122,224,.35)), then 3) drop-shadow(0 8px 2px rgba(0,0,0,.5))
    const blurTo = (src: Target, dst: Target, sigma: number) => {
      const p = (from: Tex, to: Target, dir: [number, number]) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb);
        const ub = this.use("blur", res);
        gl.uniformMatrix3fv(ub.u_m, false, mat3(Sc(fw, fh)));
        gl.uniform4f(ub.u_uv, 0, 0, 1, 1);
        gl.uniform2f(ub.u_dir, dir[0], dir[1]);
        gl.uniform1f(ub.u_sigma, sigma);
        gl.uniform1f(ub.u_lod, 0);
        gl.bindTexture(gl.TEXTURE_2D, from.t);
        gl.uniform1i(ub.u_t, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      p(src, f.c, [1 / fw, 0]);
      p(f.c, dst, [0, 1 / fh]);
    };
    const shadow = (src: Target, blur: Target, dst: Target, off: [number, number], col: [number, number, number, number]) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
      u = this.use("shadow", res);
      gl.uniformMatrix3fv(u.u_m, false, mat3(Sc(fw, fh)));
      gl.uniform4f(u.u_uv, 0, 0, 1, 1);
      gl.uniform2f(u.u_off, off[0], off[1]);
      gl.uniform4f(u.u_col, ...col);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src.t);
      gl.uniform1i(u.u_src, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, blur.t);
      gl.uniform1i(u.u_blur, 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.activeTexture(gl.TEXTURE0);
    };
    // Every pass flips the image vertically (targets are stored bottom-up), so
    // a and b are upside down here while c and out are upright.
    // a → (blur 2.5) b ; a over glow(b) → c ; c → a ; a → (blur 1) b ; a over shadow(b, 8 px down) → out
    blurTo(f.a, f.b, 2.5 * k);
    shadow(f.a, f.b, f.c, [0, 0], [1, 122 / 255, 224 / 255, 0.35]);
    // copy c into a so c can serve as the blur scratch buffer
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.a.fb);
    this.quad(f.c, Sc(fw, fh), res);
    blurTo(f.a, f.b, 1 * k);
    // upside-down space: "8 px further down" means sampling 8 px higher in v
    shadow(f.a, f.b, f.out, [0, -(8 * k) / fh], [0, 0, 0, 0.5]);
    gl.bindTexture(gl.TEXTURE_2D, f.out.t);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.enable(gl.BLEND);
    return { tex: f.out, pad };
  }

  render(st: SceneState) {
    const gl = this.gl;
    const t0 = performance.now();
    try {
      this.draw(st);
    } finally {
      if (!this.drawn) performance.measure("scene:first-frame", { start: t0 });
      this.drawn = true;
    }
  }
  private drawn = false;

  private draw(st: SceneState) {
    const gl = this.gl;
    if (!this.scene) return;
    const fw = this.scene.w;
    const fh = this.scene.h;
    const res: [number, number] = [fw, fh];
    const { s, oy } = sliceMapping(this.w, this.h);
    const ferrari = this.ferrariLayer();
    const halo = this.blurredLayer("halo", st.halo.blur);
    const sun = this.blurredLayer("sun", st.sun.blur);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.fb);
    gl.viewport(0, 0, fw, fh);
    gl.disable(gl.BLEND);
    // sky
    let u = this.use("sky", res);
    gl.uniformMatrix3fv(u.u_m, false, mat3(Sc(fw, fh)));
    gl.uniform4f(u.u_uv, 0, 0, 1, 1);
    gl.uniform1f(u.u_y0, oy * this.dpr);
    gl.uniform1f(u.u_k, s * this.dpr);
    gl.uniform3f(u.u_c0, ...(hexRgb(COLORS.skyTop) as [number, number, number]));
    gl.uniform3f(u.u_c1, ...(hexRgb(COLORS.skyBottom) as [number, number, number]));
    gl.uniform3f(u.u_c2, ...(hexRgb(COLORS.skyEnd) as [number, number, number]));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND);

    // sun halo: its whole layer pulses around the sun's centre
    const pulse = haloPulse(st.t);
    if (halo) this.layerQuad(halo, chain(about(SUN, Sc(pulse)), T(0, st.halo.y)), st.halo.opacity, res);
    if (sun) this.layerQuad(sun, T(0, st.sun.y), st.sun.opacity, res);
    const ml = this.layers.mountainsLeft;
    const mr = this.layers.mountainsRight;
    if (ml) this.layerQuad(ml, T(st.mountainsLeft.x, st.mountainsLeft.y), st.mountainsLeft.opacity, res);
    if (mr) this.layerQuad(mr, T(st.mountainsRight.x, st.mountainsRight.y), st.mountainsRight.opacity, res);
    const floor = this.layers.floor;
    if (floor) this.layerQuad(floor, T(0, 0), st.floor.opacity, res);

    // moving grid lines (only the floor band can hold them)
    if (st.lines.opacity > 0.001) {
      u = this.use("lines", res);
      gl.uniformMatrix3fv(u.u_m, false, mat3(Sc(fw, fh)));
      gl.uniform4f(u.u_uv, 0, 0, 1, 1);
      const ys = new Float32Array(GRID.linesH);
      const ws = new Float32Array(GRID.linesH);
      const as = new Float32Array(GRID.linesH);
      for (let i = 0; i < GRID.linesH; i++) {
        const l = gridLine(i, st.t);
        ys[i] = (this.h / 2 + (l.y - SCENE_H / 2) * s) * this.dpr;
        ws[i] = l.width;
        as[i] = l.opacity;
      }
      gl.uniform1fv(u.u_y, ys);
      gl.uniform1fv(u.u_w, ws);
      gl.uniform1fv(u.u_a, as);
      gl.uniform1f(u.u_h, (s * this.dpr) / 2);
      gl.uniform1f(u.u_dpr, this.dpr);
      gl.uniform1f(u.u_op, st.lines.opacity);
      const top = Math.max(0, Math.floor((oy + 600 * s) * this.dpr));
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, 0, fw, Math.max(0, fh - top));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.SCISSOR_TEST);
    }

    // palms: entrance group (rotate around the fill-box based origin, y), then the sway
    this.palms.forEach((p, i) => {
      const ps = st.palms[i];
      const def = PALMS[i];
      const m = chain(about(p.origin, chain(T(0, ps.y), R(ps.rotate))), about({ x: def.x, y: def.y }, R(ps.sway)));
      this.layerQuad(p, m, ps.opacity, res);
    });

    // servers: two walls, the nearest (index 0) on top
    const toScene = this.sceneToDevice();
    const c = { x: SERVER_BOX.w / 2, y: SERVER_BOX.h / 2 };
    const padUnit = chain(T(-2, -2), Sc(SERVER_BOX.w + 4, SERVER_BOX.h + 4));
    const wall = (list: ServerState[], origin: { x: number; y: number }, count: number) => {
      for (let i = count - 1; i >= 0; i--) {
        const sv = list[i];
        const b = sv.box;
        if (this.backingTex && b.opacity > 0.001)
          this.quad(this.backingTex, chain(toScene, T(origin.x, origin.y), T(b.x, b.y), about(c, Sc(b.scale, b.scale * 0.75)), padUnit), res, b.opacity);
        const im = sv.img;
        const bright = 1 - i / count + 0.25;
        if (this.serverTex && im.opacity > 0.001)
          this.quad(this.serverTex, chain(toScene, T(origin.x, origin.y), T(im.x, im.y), about(c, Sc(im.scale * im.scaleX, im.scale)), padUnit), res, im.opacity, bright);
      }
    };
    wall(st.serversLeft, SERVER_ORIGIN.left, SERVERS_LEFT.length);
    wall(st.serversRight, SERVER_ORIGIN.right, SERVERS_RIGHT.length);

    // the Ferrari: translate(-170px) then framer's x/y/scale around the box centre
    if (ferrari && st.ferrari.opacity > 0.001) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.fb);
      gl.viewport(0, 0, fw, fh);
      const fx = st.ferrari;
      const bc = { x: FERRARI_BOX.w / 2, y: FERRARI_BOX.h / 2 };
      const local = chain(T(FERRARI_BOX.x, FERRARI_BOX.y), T(FERRARI_BOX.shiftX + fx.x, fx.y), about(bc, Sc(fx.scale)));
      const unit = chain(T(-ferrari.pad, -ferrari.pad), Sc(FERRARI_BOX.w + ferrari.pad * 2, FERRARI_BOX.h + ferrari.pad * 2));
      this.quad(ferrari.tex, chain(toScene, local, unit), res, fx.opacity);
    }

    // CRT pass to the screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, fw, fh);
    gl.disable(gl.BLEND);
    u = this.use("crt", res);
    gl.uniformMatrix3fv(u.u_m, false, mat3(Sc(fw, fh)));
    gl.uniform4f(u.u_uv, 0, 0, 1, 1);
    gl.uniform2f(u.u_k, this.crtK[0], this.crtK[1]);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.scene.t);
    gl.uniform1i(u.u_scene, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.map.t);
    gl.uniform1i(u.u_map, 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.BLEND);
  }

  dispose() {
    const ext = this.gl.getExtension("WEBGL_lose_context");
    ext?.loseContext();
  }
}

export { SCENE_W, SERVERS_LEFT, SERVERS_RIGHT };
