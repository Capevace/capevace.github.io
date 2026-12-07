// Snake.exe game rules: pure state + step function, no DOM. The component
// owns the timing (fixed ticks) and the renderer only reads this state.

export type Dir = "up" | "down" | "left" | "right";
export type Cell = { x: number; y: number };
export type Status = "ready" | "playing" | "paused" | "over";

export type Game = {
  cols: number;
  rows: number;
  /** head first */
  snake: Cell[];
  dir: Dir;
  /** buffered turns (max 2), so quick double-taps are not lost */
  queue: Dir[];
  food: Cell;
  /** short-lived golden bonus that appears every few foods */
  bonus: (Cell & { ttl: number }) | null;
  eaten: number;
  score: number;
  status: Status;
  /** cells to grow by on the next steps */
  grow: number;
  /** tick counter, drives small sprite animations */
  tick: number;
};

const VEC: Record<Dir, Cell> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const OPPOSITE: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };

export const BONUS_EVERY = 5;
const BONUS_TTL = 40;

export function newGame(cols: number, rows: number): Game {
  const y = Math.floor(rows / 2);
  const x = Math.max(3, Math.floor(cols / 3));
  const snake = [
    { x, y },
    { x: x - 1, y },
    { x: x - 2, y },
  ];
  const g: Game = {
    cols,
    rows,
    snake,
    dir: "right",
    queue: [],
    food: { x: 0, y: 0 },
    bonus: null,
    eaten: 0,
    score: 0,
    status: "ready",
    grow: 0,
    tick: 0,
  };
  g.food = freeCell(g) ?? { x: cols - 2, y };
  return g;
}

/** Milliseconds per step: starts relaxed, speeds up with every food. */
export const stepMs = (g: Game) => Math.max(58, 150 - g.eaten * 4);
export const level = (g: Game) => 1 + Math.floor(g.eaten / BONUS_EVERY);

export function turn(g: Game, d: Dir) {
  const last = g.queue.length ? g.queue[g.queue.length - 1] : g.dir;
  if (d === last || d === OPPOSITE[last] || g.queue.length >= 2) return;
  g.queue.push(d);
}

const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

function freeCell(g: Game): Cell | null {
  const taken = new Set(g.snake.map((c) => c.y * g.cols + c.x));
  if (g.bonus) taken.add(g.bonus.y * g.cols + g.bonus.x);
  taken.add(g.food.y * g.cols + g.food.x);
  const free = g.cols * g.rows - taken.size;
  if (free <= 0) return null;
  let n = Math.floor(Math.random() * free);
  for (let i = 0; i < g.cols * g.rows; i++) {
    if (taken.has(i)) continue;
    if (n-- === 0) return { x: i % g.cols, y: Math.floor(i / g.cols) };
  }
  return null;
}

export type StepEvent = "none" | "eat" | "bonus" | "die";

/** Advance one tick. Mutates the game and reports what happened. */
export function step(g: Game): StepEvent {
  if (g.status !== "playing") return "none";
  g.tick++;
  const next = g.queue.shift();
  if (next) g.dir = next;
  const v = VEC[g.dir];
  const head = { x: g.snake[0].x + v.x, y: g.snake[0].y + v.y };

  if (head.x < 0 || head.y < 0 || head.x >= g.cols || head.y >= g.rows) {
    g.status = "over";
    return "die";
  }
  // The tail moves away this tick unless we are growing, so it is allowed
  const body = g.grow > 0 ? g.snake : g.snake.slice(0, -1);
  if (body.some((c) => same(c, head))) {
    g.status = "over";
    return "die";
  }

  g.snake.unshift(head);
  if (g.grow > 0) g.grow--;
  else g.snake.pop();

  let ev: StepEvent = "none";
  if (same(head, g.food)) {
    g.eaten++;
    g.score += 10 * level(g);
    g.grow += 1;
    ev = "eat";
    const cell = freeCell(g);
    if (!cell) {
      g.status = "over";
      return "eat";
    }
    g.food = cell;
    if (g.eaten % BONUS_EVERY === 0 && !g.bonus) {
      const b = freeCell(g);
      if (b) g.bonus = { ...b, ttl: BONUS_TTL };
    }
  } else if (g.bonus && same(head, g.bonus)) {
    g.score += 25 + g.bonus.ttl * level(g);
    g.grow += 2;
    g.bonus = null;
    ev = "bonus";
  }
  if (g.bonus && --g.bonus.ttl <= 0) g.bonus = null;
  return ev;
}
