// Side panel (wide windows): captured pieces and the move list.
import React, { useEffect, useRef } from "react";
import type { Color, Move, PieceSymbol } from "chess.js";
import { pieceUri } from "./sprites";

const ORDER: PieceSymbol[] = ["q", "r", "b", "n", "p"];

function Captured({ moves, by }: { moves: Move[]; by: Color }) {
  // pieces captured BY `by` are the opponent's
  const taken = moves.filter((m) => m.color === by && m.captured).map((m) => m.captured!) as PieceSymbol[];
  taken.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  const victim: Color = by === "w" ? "b" : "w";
  return (
    <div className="ch-captured" aria-label={`Captured by ${by === "w" ? "White" : "Black"}`}>
      {taken.length ? taken.map((t, i) => <img key={i} src={pieceUri(victim, t)} alt={t} width={16} height={16} />) : <span>—</span>}
    </div>
  );
}

export function Panel({ history, player }: { history: Move[]; player: Color }) {
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [history.length]);

  const pairs: [Move, Move | undefined][] = [];
  for (let i = 0; i < history.length; i += 2) pairs.push([history[i], history[i + 1]]);
  const them: Color = player === "w" ? "b" : "w";

  return (
    <div className="ch-panel">
      <div className="ch-label">Computer</div>
      <Captured moves={history} by={them} />
      <div className="ch-label">Moves</div>
      <ol className="ch-moves" ref={listRef}>
        {pairs.map(([w, b], i) => (
          <li key={i}>
            <span className="ch-num">{i + 1}.</span>
            <span>{w.san}</span>
            <span>{b?.san ?? ""}</span>
          </li>
        ))}
        {!pairs.length && <li className="ch-empty">No moves yet</li>}
      </ol>
      <div className="ch-label">You</div>
      <Captured moves={history} by={player} />
    </div>
  );
}
