// The 8×8 board: DOM squares (buttons, roving focus with the arrow keys),
// pixel sprites, and highlights for selection, legal moves, last move, check.
import React, { useLayoutEffect, useRef, useState } from "react";
import type { Color, PieceSymbol, Square } from "chess.js";
import { pieceUri } from "./sprites";

export type BoardCell = { color: Color; type: PieceSymbol } | null;

type Props = {
  /** board()[row][file], row 0 = rank 8 */
  cells: BoardCell[][];
  size: number;
  flipped: boolean;
  selected: Square | null;
  targets: Set<Square>;
  lastMove: { from: Square; to: Square } | null;
  checkSquare: Square | null;
  reduced: boolean;
  onSquare: (sq: Square) => void;
};

const FILES = "abcdefgh";
const nameOf = (row: number, file: number) => (FILES[file] + (8 - row)) as Square;
const PIECE_NAMES: Record<PieceSymbol, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };

export function Board({ cells, size, flipped, selected, targets, lastMove, checkSquare, reduced, onSquare }: Props) {
  const sq = Math.floor(size / 8);
  // Sprites at an integer multiple of 16 device pixels stay crisp; on small
  // boards where that would leave them tiny, accept uneven scaling instead
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const crisp = Math.floor((sq * dpr * 0.92) / 16) * 16 / dpr;
  const sprite = crisp >= sq * 0.72 ? crisp : Math.floor(sq * 0.86);
  const gridRef = useRef<HTMLDivElement>(null);
  const [focus, setFocus] = useState<Square>("e2");

  // Slide the moved piece from its old square (transform only)
  const moveKey = lastMove ? lastMove.from + lastMove.to : "";
  useLayoutEffect(() => {
    if (!lastMove || reduced) return;
    const img = gridRef.current?.querySelector<HTMLElement>(`[data-sq="${lastMove.to}"] img`);
    if (!img) return;
    const df = (lastMove.from.charCodeAt(0) - lastMove.to.charCodeAt(0)) * sq * (flipped ? -1 : 1);
    const dr = (Number(lastMove.to[1]) - Number(lastMove.from[1])) * sq * (flipped ? -1 : 1);
    img.animate([{ transform: `translate(${df}px, ${dr}px)` }, { transform: "translate(0, 0)" }], {
      duration: 170,
      easing: "cubic-bezier(.3,.7,.4,1)",
    });
  }, [moveKey]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    const s = flipped ? -1 : 1;
    const row = Math.min(7, Math.max(0, 8 - Number(focus[1]) + d[0] * s));
    const file = Math.min(7, Math.max(0, focus.charCodeAt(0) - 97 + d[1] * s));
    const next = nameOf(row, file);
    setFocus(next);
    gridRef.current?.querySelector<HTMLElement>(`[data-sq="${next}"]`)?.focus();
  };

  const rows = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const files = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  return (
    <div className="ch-board-frame">
      <div
        ref={gridRef}
        className="ch-board"
        role="grid"
        aria-label="Chess board"
        style={{ width: sq * 8, height: sq * 8, gridTemplateColumns: `repeat(8, ${sq}px)`, gridTemplateRows: `repeat(8, ${sq}px)` }}
        onKeyDown={onKeyDown}
      >
        {rows.map((r, vi) =>
          files.map((f, vj) => {
            const name = nameOf(r, f);
            const piece = cells[r][f];
            const dark = (r + f) % 2 === 1;
            const isTarget = targets.has(name);
            return (
              <button
                key={name}
                type="button"
                data-sq={name}
                className="ch-sq"
                data-dark={dark || undefined}
                data-last={lastMove && (lastMove.from === name || lastMove.to === name) ? "" : undefined}
                data-sel={selected === name || undefined}
                data-check={checkSquare === name || undefined}
                data-target={isTarget ? (piece ? "capture" : "move") : undefined}
                tabIndex={focus === name ? 0 : -1}
                aria-label={`${name}${piece ? `, ${piece.color === "w" ? "white" : "black"} ${PIECE_NAMES[piece.type]}` : ""}`}
                onFocus={() => setFocus(name)}
                onClick={() => onSquare(name)}
              >
                {piece && (
                  <img
                    src={pieceUri(piece.color, piece.type)}
                    alt=""
                    width={sprite}
                    height={sprite}
                    draggable={false}
                  />
                )}
                {vj === 0 && sq >= 40 && <span className="ch-coord ch-rank">{8 - r}</span>}
                {vi === 7 && sq >= 40 && <span className="ch-coord ch-file">{FILES[f]}</span>}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
