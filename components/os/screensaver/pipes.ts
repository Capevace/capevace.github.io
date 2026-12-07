// 3D Pipes, after the Windows NT/98 screensaver: a few pipes grow cell by
// cell through a 3D grid, turning at random, with a ball joint at every bend
// (and, very rarely, a teapot). When the box is full the scene clears and
// starts over from a new angle.
//
// All pipe pieces are two InstancedMeshes (cylinders, balls), so the whole
// scene is two draw calls plus the odd teapot. The loop renders only on
// frames where a piece was added.
import {
  AmbientLight,
  Color,
  CylinderGeometry,
  DirectionalLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshPhongMaterial,
  PerspectiveCamera,
  Quaternion,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from "three";
import { TeapotGeometry } from "three/examples/jsm/geometries/TeapotGeometry.js";

// The classic primaries, nudged toward the desktop's synthwave palette
const PALETTE = [0xff3b3b, 0x2fe08a, 0x3a6bff, 0xffd23f, 0x33e1ff, 0xff4fc3, 0xb06bff, 0xff9e4a, 0xf2ecff];

const DIRS = [
  new Vector3(1, 0, 0),
  new Vector3(-1, 0, 0),
  new Vector3(0, 1, 0),
  new Vector3(0, -1, 0),
  new Vector3(0, 0, 1),
  new Vector3(0, 0, -1),
];
const UP = new Vector3(0, 1, 0);
const PIPE_R = 0.17;
const BALL_R = 0.26;
const MAX_SEG = 1100;
const MAX_BALL = MAX_SEG + 64;
const PIPES = 4;

interface Pipe {
  pos: Vector3;
  dir: number; // index into DIRS, -1 before the first step
  color: Color;
  dead: boolean;
}

export function startPipes(canvas: HTMLCanvasElement, { slow = false } = {}): () => void {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 1);

  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.5, 200);
  scene.add(new AmbientLight(0xffffff, 0.35));
  const key = new DirectionalLight(0xffffff, 2.6);
  key.position.set(-0.6, 1, 0.9);
  const fill = new DirectionalLight(0xb9a6ff, 0.8);
  fill.position.set(1, -0.4, 0.4);
  // lights follow the camera so the shading always reads the same
  camera.add(key, fill);
  scene.add(camera);

  const segGeo = new CylinderGeometry(PIPE_R, PIPE_R, 1, 14, 1);
  const ballGeo = new SphereGeometry(BALL_R, 16, 12);
  const mat = new MeshPhongMaterial({ color: 0xffffff, specular: 0x8a8a8a, shininess: 70 });
  const segs = new InstancedMesh(segGeo, mat, MAX_SEG);
  const balls = new InstancedMesh(ballGeo, mat, MAX_BALL);
  // create the colour buffers up front (one shader variant from the start)
  segs.setColorAt(0, new Color());
  balls.setColorAt(0, new Color());
  segs.count = balls.count = 0;
  segs.frustumCulled = balls.frustumCulled = false;
  scene.add(segs, balls);
  let teapotGeo: TeapotGeometry | null = null;
  const teapots: Mesh[] = [];

  // grid size follows the screen's shape, chosen at each restart
  let nx = 20;
  const ny = 13;
  const nz = 13;
  const used = new Set<number>();
  const cellKey = (v: Vector3) => (v.x * 64 + v.y) * 64 + v.z;
  const inside = (v: Vector3) => v.x >= 0 && v.y >= 0 && v.z >= 0 && v.x < nx && v.y < ny && v.z < nz;
  const free = (v: Vector3) => inside(v) && !used.has(cellKey(v));
  const world = (v: Vector3, out = new Vector3()) => out.set(v.x - (nx - 1) / 2, v.y - (ny - 1) / 2, v.z - (nz - 1) / 2);

  const m = new Matrix4();
  const q = new Quaternion();
  const one = new Vector3(1, 1, 1);
  const tmp = new Vector3();
  const tmp2 = new Vector3();

  const addBall = (cell: Vector3, color: Color) => {
    if (balls.count >= MAX_BALL) return;
    m.makeTranslation(world(cell, tmp));
    balls.setMatrixAt(balls.count, m);
    balls.setColorAt(balls.count, color);
    balls.count++;
    balls.instanceMatrix.needsUpdate = true;
    balls.instanceColor!.needsUpdate = true;
  };
  const addTeapot = (cell: Vector3, color: Color, dir: Vector3) => {
    teapotGeo ??= new TeapotGeometry(0.32, 6);
    const t = new Mesh(teapotGeo, new MeshPhongMaterial({ color, specular: 0x8a8a8a, shininess: 70 }));
    world(cell, t.position);
    t.quaternion.setFromUnitVectors(new Vector3(1, 0, 0), dir);
    scene.add(t);
    teapots.push(t);
  };
  const addSeg = (from: Vector3, d: Vector3, color: Color) => {
    world(from, tmp).addScaledVector(d, 0.5);
    q.setFromUnitVectors(UP, d);
    m.compose(tmp, q, one);
    segs.setMatrixAt(segs.count, m);
    segs.setColorAt(segs.count, color);
    segs.count++;
    segs.instanceMatrix.needsUpdate = true;
    segs.instanceColor!.needsUpdate = true;
  };

  let pipes: Pipe[] = [];
  let colorIx = Math.floor(Math.random() * PALETTE.length);
  const spawn = (): boolean => {
    for (let i = 0; i < 40; i++) {
      const p = new Vector3(
        Math.floor(Math.random() * nx),
        Math.floor(Math.random() * ny),
        Math.floor(Math.random() * nz),
      );
      if (!free(p)) continue;
      used.add(cellKey(p));
      const color = new Color(PALETTE[colorIx++ % PALETTE.length]);
      addBall(p, color);
      pipes.push({ pos: p, dir: -1, color, dead: false });
      return true;
    }
    return false;
  };

  const step = (p: Pipe) => {
    const opts: number[] = [];
    for (let i = 0; i < 6; i++) {
      if (p.dir >= 0 && (i ^ 1) === p.dir) continue; // no reversing
      if (free(tmp2.copy(p.pos).add(DIRS[i]))) opts.push(i);
    }
    if (!opts.length) {
      p.dead = true;
      addBall(p.pos, p.color); // end cap
      return;
    }
    const straight = p.dir >= 0 && opts.includes(p.dir);
    const d = straight && Math.random() < 0.72 ? p.dir : opts[Math.floor(Math.random() * opts.length)];
    if (p.dir >= 0 && d !== p.dir) {
      if (Math.random() < 1 / 400) addTeapot(p.pos, p.color, DIRS[p.dir]);
      else addBall(p.pos, p.color);
    }
    addSeg(p.pos, DIRS[d], p.color);
    p.pos = p.pos.clone().add(DIRS[d]);
    used.add(cellKey(p.pos));
    p.dir = d;
  };

  // ── camera ──
  let w = 0;
  let h = 0;
  const frame = () => {
    w = canvas.clientWidth || window.innerWidth;
    h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const t = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(ny / 2 / t, nx / 2 / (t * camera.aspect)) * 1.05 + nz * 0.45;
    camera.position.setFromSphericalCoords(dist, camera.userData.phi ?? Math.PI / 2, camera.userData.theta ?? 0);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  };

  const reset = () => {
    for (const t of teapots) {
      scene.remove(t);
      (t.material as MeshPhongMaterial).dispose();
    }
    teapots.length = 0;
    used.clear();
    pipes = [];
    segs.count = balls.count = 0;
    const aspect = (canvas.clientWidth || window.innerWidth) / (canvas.clientHeight || window.innerHeight || 1);
    nx = Math.max(10, Math.min(32, Math.round(ny * aspect)));
    camera.userData.theta = (Math.random() - 0.5) * 0.9;
    camera.userData.phi = Math.PI / 2 + (Math.random() - 0.5) * 0.6;
    frame();
    spawn();
  };

  // ── loop ──
  const rate = slow ? 3 : 22; // steps per second, per pipe
  let raf = 0;
  let last = performance.now();
  let acc = 0;
  let hold = 0; // ms to wait with a full scene before clearing
  let spawnIn = 0;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(now - last, 100);
    last = now;
    if (hold > 0) {
      hold -= dt;
      if (hold <= 0) (reset(), renderer.render(scene, camera));
      return;
    }
    acc += (dt * rate) / 1000;
    let changed = false;
    while (acc >= 1) {
      acc -= 1;
      changed = true;
      for (const p of pipes) if (!p.dead) step(p);
    }
    // a new pipe every ~0.8 s up to the limit; replace dead ones
    spawnIn -= dt;
    const alive = pipes.filter((p) => !p.dead).length;
    if (alive < PIPES && spawnIn <= 0) {
      spawnIn = slow ? 3000 : 800;
      if (!spawn() && alive === 0) hold = 1;
      changed = true;
    }
    if (segs.count >= MAX_SEG - PIPES) {
      pipes.forEach((p) => (p.dead = true));
      hold = slow ? 4000 : 2500;
    }
    if (changed) renderer.render(scene, camera);
  };

  const onResize = () => (frame(), renderer.render(scene, camera));
  window.addEventListener("resize", onResize);
  reset();
  renderer.render(scene, camera);
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", onResize);
    for (const t of teapots) (t.material as MeshPhongMaterial).dispose();
    teapotGeo?.dispose();
    segGeo.dispose();
    ballGeo.dispose();
    mat.dispose();
    segs.dispose();
    balls.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
