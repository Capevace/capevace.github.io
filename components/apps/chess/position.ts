// A small, fast 0x88 position for the computer player's search. chess.js
// handles the rules for the UI, but its move objects compute SAN/FEN per move,
// which is far too slow to search thousands of positions; this is make/unmake
// on plain integers instead. Square index = row * 16 + file, row 0 = rank 8.

export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
export const WHITE = 0, BLACK = 8;

// move = from | to << 7 | promo << 14 | flags << 17
export const F_CAPTURE = 1, F_EP = 2, F_CASTLE = 4, F_DOUBLE = 8;
export const mFrom = (m: number) => m & 127;
export const mTo = (m: number) => (m >> 7) & 127;
export const mPromo = (m: number) => (m >> 14) & 7;
export const mFlags = (m: number) => m >> 17;
const mk = (from: number, to: number, promo = 0, flags = 0) => from | (to << 7) | (promo << 14) | (flags << 17);

const KNIGHT = [-33, -31, -18, -14, 14, 18, 31, 33];
const KING = [-17, -16, -15, -1, 1, 15, 16, 17];
const DIAG = [-17, -15, 15, 17];
const ORTH = [-16, -1, 1, 16];

// castling bits: 1 = white O-O, 2 = white O-O-O, 4 = black O-O, 8 = black O-O-O
const CASTLE_MASK = new Uint8Array(128).fill(15);
CASTLE_MASK[0x74] = 15 & ~3; // e1
CASTLE_MASK[0x77] = 15 & ~1; // h1
CASTLE_MASK[0x70] = 15 & ~2; // a1
CASTLE_MASK[0x04] = 15 & ~12; // e8
CASTLE_MASK[0x07] = 15 & ~4; // h8
CASTLE_MASK[0x00] = 15 & ~8; // a8

export const sqName = (sq: number) => "abcdefgh"[sq & 7] + (8 - (sq >> 4));
export const sqIndex = (name: string) => (8 - Number(name[1])) * 16 + (name.charCodeAt(0) - 97);

type Undo = { move: number; captured: number; castling: number; ep: number };

export class Position {
  board = new Uint8Array(128);
  side = WHITE;
  castling = 0;
  ep = -1;
  kings = [0, 0];
  private stack: Undo[] = [];

  constructor(fen: string) {
    const [placement, turn, castle, ep] = fen.split(" ");
    let row = 0;
    let file = 0;
    for (const ch of placement) {
      if (ch === "/") {
        row++;
        file = 0;
      } else if (ch >= "1" && ch <= "8") file += Number(ch);
      else {
        const type = " pnbrqk".indexOf(ch.toLowerCase());
        const color = ch === ch.toLowerCase() ? BLACK : WHITE;
        const sq = row * 16 + file;
        this.board[sq] = type | color;
        if (type === K) this.kings[color ? 1 : 0] = sq;
        file++;
      }
    }
    this.side = turn === "b" ? BLACK : WHITE;
    for (const c of castle ?? "") this.castling |= c === "K" ? 1 : c === "Q" ? 2 : c === "k" ? 4 : c === "q" ? 8 : 0;
    this.ep = ep && ep !== "-" ? sqIndex(ep) : -1;
  }

  /** Is `sq` attacked by pieces of color `by`? */
  attacked(sq: number, by: number): boolean {
    const b = this.board;
    // pawns: a white pawn attacks upward (towards row 0)
    const pd = by === WHITE ? 16 : -16;
    for (const d of [pd - 1, pd + 1]) {
      const s = sq + d;
      if (!(s & 0x88) && b[s] === (P | by)) return true;
    }
    for (const d of KNIGHT) {
      const s = sq + d;
      if (!(s & 0x88) && b[s] === (N | by)) return true;
    }
    for (const d of KING) {
      const s = sq + d;
      if (!(s & 0x88) && b[s] === (K | by)) return true;
    }
    for (const d of DIAG) {
      for (let s = sq + d; !(s & 0x88); s += d) {
        const p = b[s];
        if (!p) continue;
        if ((p & 8) === by && ((p & 7) === B || (p & 7) === Q)) return true;
        break;
      }
    }
    for (const d of ORTH) {
      for (let s = sq + d; !(s & 0x88); s += d) {
        const p = b[s];
        if (!p) continue;
        if ((p & 8) === by && ((p & 7) === R || (p & 7) === Q)) return true;
        break;
      }
    }
    return false;
  }

  inCheck(side = this.side) {
    return this.attacked(this.kings[side ? 1 : 0], side ^ 8);
  }

  /** Pseudo-legal moves (may leave the king in check; `make` rejects those). */
  moves(capturesOnly = false): number[] {
    const out: number[] = [];
    const b = this.board;
    const us = this.side;
    const them = us ^ 8;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) {
        sq += 7;
        continue;
      }
      const p = b[sq];
      if (!p || (p & 8) !== us) continue;
      const t = p & 7;
      if (t === P) {
        const dir = us === WHITE ? -16 : 16;
        const startRow = us === WHITE ? 6 : 1;
        const promoRow = us === WHITE ? 0 : 7;
        const one = sq + dir;
        const pushPawn = (to: number, flags: number) => {
          if (to >> 4 === promoRow) for (const pr of [Q, N, R, B]) out.push(mk(sq, to, pr, flags));
          else out.push(mk(sq, to, 0, flags));
        };
        if (!capturesOnly && !(one & 0x88) && !b[one]) {
          pushPawn(one, 0);
          const two = one + dir;
          if (sq >> 4 === startRow && !b[two]) out.push(mk(sq, two, 0, F_DOUBLE));
        }
        if (capturesOnly && !(one & 0x88) && !b[one] && one >> 4 === promoRow) out.push(mk(sq, one, Q, 0));
        for (const d of [dir - 1, dir + 1]) {
          const to = sq + d;
          if (to & 0x88) continue;
          if (b[to] && (b[to] & 8) === them) pushPawn(to, F_CAPTURE);
          else if (to === this.ep) out.push(mk(sq, to, 0, F_CAPTURE | F_EP));
        }
        continue;
      }
      const slide = t === B || t === R || t === Q;
      const dirs = t === N ? KNIGHT : t === K ? KING : t === B ? DIAG : t === R ? ORTH : KING;
      for (const d of dirs) {
        for (let to = sq + d; !(to & 0x88); to += d) {
          const q = b[to];
          if (q) {
            if ((q & 8) === them) out.push(mk(sq, to, 0, F_CAPTURE));
            break;
          }
          if (!capturesOnly) out.push(mk(sq, to));
          if (!slide) break;
        }
      }
      if (t === K && !capturesOnly) this.castles(sq, out);
    }
    return out;
  }

  private castles(sq: number, out: number[]) {
    const b = this.board;
    const white = this.side === WHITE;
    const home = white ? 0x74 : 0x04;
    if (sq !== home) return;
    const them = this.side ^ 8;
    const ks = white ? 1 : 4;
    const qs = white ? 2 : 8;
    if (this.castling & ks && !b[sq + 1] && !b[sq + 2] && b[sq + 3] === (R | this.side))
      if (!this.attacked(sq, them) && !this.attacked(sq + 1, them) && !this.attacked(sq + 2, them))
        out.push(mk(sq, sq + 2, 0, F_CASTLE));
    if (this.castling & qs && !b[sq - 1] && !b[sq - 2] && !b[sq - 3] && b[sq - 4] === (R | this.side))
      if (!this.attacked(sq, them) && !this.attacked(sq - 1, them) && !this.attacked(sq - 2, them))
        out.push(mk(sq, sq - 2, 0, F_CASTLE));
  }

  /** Play a move; returns false (and leaves the position unchanged) if it was illegal. */
  make(m: number): boolean {
    const b = this.board;
    const from = mFrom(m);
    const to = mTo(m);
    const flags = mFlags(m);
    const p = b[from];
    const us = this.side;
    let captured = b[to];
    this.stack.push({ move: m, captured, castling: this.castling, ep: this.ep });

    if (flags & F_EP) {
      const cap = to + (us === WHITE ? 16 : -16);
      captured = b[cap];
      this.stack[this.stack.length - 1].captured = captured;
      b[cap] = 0;
    }
    b[to] = mPromo(m) ? mPromo(m) | us : p;
    b[from] = 0;
    if (flags & F_CASTLE) {
      if (to > from) {
        b[from + 1] = b[from + 3];
        b[from + 3] = 0;
      } else {
        b[from - 1] = b[from - 4];
        b[from - 4] = 0;
      }
    }
    if ((p & 7) === K) this.kings[us ? 1 : 0] = to;
    this.castling &= CASTLE_MASK[from] & CASTLE_MASK[to];
    this.ep = flags & F_DOUBLE ? (from + to) >> 1 : -1;
    this.side = us ^ 8;
    if (this.attacked(this.kings[us ? 1 : 0], this.side)) {
      this.unmake();
      return false;
    }
    return true;
  }

  unmake() {
    const u = this.stack.pop()!;
    const b = this.board;
    const m = u.move;
    const from = mFrom(m);
    const to = mTo(m);
    const flags = mFlags(m);
    this.side ^= 8;
    const us = this.side;
    const moved = mPromo(m) ? P | us : b[to];
    b[from] = moved;
    if (flags & F_EP) {
      b[to] = 0;
      b[to + (us === WHITE ? 16 : -16)] = u.captured;
    } else b[to] = u.captured;
    if (flags & F_CASTLE) {
      if (to > from) {
        b[from + 3] = b[from + 1];
        b[from + 1] = 0;
      } else {
        b[from - 4] = b[from - 1];
        b[from - 1] = 0;
      }
    }
    if ((moved & 7) === K) this.kings[us ? 1 : 0] = from;
    this.castling = u.castling;
    this.ep = u.ep;
  }

  /** Number of moves made since construction */
  ply() {
    return this.stack.length;
  }

  /** Captured piece of the move about to be played (for ordering/eval). */
  victim(m: number) {
    return mFlags(m) & F_EP ? P : this.board[mTo(m)] & 7;
  }
}

export const moveToUci = (m: number) => sqName(mFrom(m)) + sqName(mTo(m)) + (mPromo(m) ? " pnbrqk"[mPromo(m)] : "");
