// The computer player: iterative-deepening alpha-beta with quiescence,
// MVV-LVA + killer move ordering, material + piece-square evaluation.
import { B, F_CAPTURE, K, mFlags, mFrom, moveToUci, mPromo, P, Position, Q, WHITE } from "./position";

const VALUE = [0, 100, 320, 330, 500, 900, 0];

// Piece-square tables from White's point of view, row 0 = rank 8
// (after Tomasz Michniewski's "simplified evaluation function").
// prettier-ignore
const PST: number[][] = [
  [],
  [ 0, 0, 0, 0, 0, 0, 0, 0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5, 5,10,25,25,10, 5, 5,
    0, 0, 0,20,20, 0, 0, 0, 5,-5,-10,0, 0,-10,-5, 5, 5,10,10,-20,-20,10,10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30,
   -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10,
   -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
   -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5,
   0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
   -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
];
// prettier-ignore
const KING_END = [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30,
  -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50];

const MATE = 100000;

export type Level = "easy" | "normal" | "hard";
const LEVELS: Record<Level, { depth: number; ms: number; noise: number }> = {
  easy: { depth: 2, ms: 400, noise: 80 },
  normal: { depth: 4, ms: 1500, noise: 10 },
  hard: { depth: 6, ms: 2500, noise: 0 },
};

class Abort extends Error {}

export class Searcher {
  private pos: Position;
  private nodes = 0;
  private deadline = 0;
  private killers: number[][] = [];
  private endgame = false;

  constructor(fen: string) {
    this.pos = new Position(fen);
  }

  private evaluate(): number {
    const b = this.pos.board;
    let s = 0;
    const bishops = [0, 0];
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) {
        sq += 7;
        continue;
      }
      const p = b[sq];
      if (!p) continue;
      const t = p & 7;
      const white = (p & 8) === WHITE;
      const idx = white ? (sq >> 4) * 8 + (sq & 7) : (7 - (sq >> 4)) * 8 + (sq & 7);
      const table = t === K && this.endgame ? KING_END : PST[t];
      const v = VALUE[t] + table[idx];
      s += white ? v : -v;
      if (t === B) bishops[white ? 0 : 1]++;
    }
    if (bishops[0] >= 2) s += 30;
    if (bishops[1] >= 2) s -= 30;
    return this.pos.side === WHITE ? s : -s;
  }

  private order(moves: number[], ply: number, first = 0) {
    const killers = this.killers[ply] ?? [];
    const score = (m: number) => {
      if (m === first) return 1e6;
      let s = 0;
      if (mFlags(m) & F_CAPTURE) s += 10000 + VALUE[this.pos.victim(m)] * 10 - VALUE[this.pos.board[mFrom(m)] & 7] / 10;
      if (mPromo(m)) s += 9000 + VALUE[mPromo(m)];
      if (m === killers[0] || m === killers[1]) s += 5000;
      return s;
    };
    const scored = moves.map((m) => [score(m), m] as const);
    scored.sort((a, b) => b[0] - a[0]);
    return scored.map((x) => x[1]);
  }

  private tick() {
    if ((++this.nodes & 1023) === 0 && Date.now() > this.deadline) throw new Abort();
  }

  private quiesce(alpha: number, beta: number, ply: number): number {
    this.tick();
    const stand = this.evaluate();
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (ply > 12) return alpha;
    for (const m of this.order(this.pos.moves(true), ply)) {
      if (!this.pos.make(m)) continue;
      const v = -this.quiesce(-beta, -alpha, ply + 1);
      this.pos.unmake();
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }

  private negamax(depth: number, alpha: number, beta: number, ply: number): number {
    if (depth <= 0) return this.quiesce(alpha, beta, ply);
    this.tick();
    const inCheck = this.pos.inCheck();
    if (inCheck) depth++; // check extension
    let legal = 0;
    for (const m of this.order(this.pos.moves(), ply)) {
      if (!this.pos.make(m)) continue;
      legal++;
      const v = -this.negamax(depth - 1, -beta, -alpha, ply + 1);
      this.pos.unmake();
      if (v >= beta) {
        if (!(mFlags(m) & F_CAPTURE)) {
          const k = (this.killers[ply] ??= [0, 0]);
          if (k[0] !== m) {
            k[1] = k[0];
            k[0] = m;
          }
        }
        return beta;
      }
      if (v > alpha) alpha = v;
    }
    if (!legal) return inCheck ? -MATE + ply : 0;
    return alpha;
  }

  /** Best move as UCI ("e2e4", "e7e8q"), restricted to `legal` (from chess.js) when given. */
  best(level: Level, legal?: string[]): string | null {
    const cfg = LEVELS[level];
    this.deadline = Date.now() + cfg.ms;
    this.nodes = 0;
    this.endgame = this.material() <= 1500;
    let root = this.pos.moves().filter((m) => {
      if (!this.pos.make(m)) return false;
      this.pos.unmake();
      return !legal || legal.includes(moveToUci(m));
    });
    if (!root.length) return null;
    // Underpromotions are never worth searching at the root here
    root = root.filter((m) => !mPromo(m) || mPromo(m) === Q);

    let scores = new Map<number, number>();
    for (let depth = 1; depth <= cfg.depth; depth++) {
      const next = new Map<number, number>();
      const ordered = depth === 1 ? this.order(root, 0) : [...root].sort((a, b) => (scores.get(b) ?? 0) - (scores.get(a) ?? 0));
      try {
        let alpha = -MATE - 1;
        for (const m of ordered) {
          this.pos.make(m);
          // Full window for noisy levels so every root move gets a real score
          const lo = cfg.noise ? -MATE - 1 : alpha;
          const v = -this.negamax(depth - 1, -MATE - 1, -lo, 1);
          this.pos.unmake();
          next.set(m, v);
          if (v > alpha) alpha = v;
        }
      } catch (e) {
        if (!(e instanceof Abort)) throw e;
        // keep the last complete iteration; unwind the position
        while (this.pos.ply() > 0) this.pos.unmake();
        break;
      }
      scores = next;
      if (Date.now() > this.deadline - cfg.ms / 2) break; // next ply would not finish
    }

    if (!scores.size) return moveToUci(this.order(root, 0)[0]);
    let bestMove = root[0];
    let bestScore = -Infinity;
    for (const [m, v] of scores) {
      const s = v + (cfg.noise ? (Math.random() * 2 - 1) * cfg.noise : 0);
      if (s > bestScore) {
        bestScore = s;
        bestMove = m;
      }
    }
    return moveToUci(bestMove);
  }

  private material() {
    let m = 0;
    for (const p of this.pos.board) if (p && (p & 7) !== K && (p & 7) !== P) m += VALUE[p & 7];
    return m;
  }
}
