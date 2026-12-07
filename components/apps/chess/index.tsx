// Chess for MateffyOS: play against a small alpha-beta engine that runs in a
// Web Worker. chess.js enforces the rules; the board is DOM + pixel sprites.
import React, { useEffect, useRef, useState } from "react";
import type { Color } from "chess.js";
import { Board } from "./Board";
import { useElementSize, useMediaQuery } from "./hooks";
import { Panel } from "./Panel";
import type { Level } from "./search";
import { pieceUri } from "./sprites";
import { useChessGame } from "./useChessGame";
import "./chess.css";

const FRAME = 8; // board bevel, both sides

export default function App({ active }: { active: boolean; close: () => void }) {
  const g = useChessGame();
  const gRef = useRef(g);
  gRef.current = g;
  const mainRef = useRef<HTMLDivElement>(null);
  const main = useElementSize(mainRef);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [dismissed, setDismissed] = useState(-1);

  // Board size from the space we have; the move list goes beside it when wide
  let side = false;
  let boardPx = 0;
  let panelW = 0;
  if (main) {
    side = main.w >= 440 && main.w - main.h >= 140;
    panelW = side ? Math.min(220, Math.max(140, main.w - main.h - 6)) : 0;
    boardPx = Math.max(8 * 12, Math.floor((Math.min(main.w - (side ? panelW + 6 : 0), main.h) - FRAME) / 8) * 8);
  }

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const g = gRef.current;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if ((e.key === "z" && (e.ctrlKey || e.metaKey)) || (e.key === "u" && !e.ctrlKey && !e.metaKey)) {
        e.preventDefault();
        g.undo();
      } else if (e.key === "n" && !e.ctrlKey && !e.metaKey) {
        g.newGame(g.player);
      } else if (e.key === "Escape") {
        g.setSelected(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  const showOutcome = g.outcome && dismissed !== g.history.length;
  const status = g.outcome
    ? `${g.outcome.title} ${g.outcome.detail}`
    : g.thinking
      ? "Computer is thinking…"
      : g.inCheck
        ? "Check! Your move."
        : g.myTurn
          ? "Your move."
          : "…";

  const sideBtn = (c: Color, label: string) => (
    <button
      type="button"
      className="ch-btn"
      aria-pressed={g.player === c}
      title={`New game as ${label}`}
      aria-label={`Play as ${label}`}
      onClick={() => g.newGame(c)}
    >
      <img src={pieceUri(c, "k")} alt="" width={16} height={16} />
      <span className="ch-wide">{label}</span>
    </button>
  );

  return (
    <div className="ch-root">
      <div className="ch-toolbar">
        <button type="button" className="ch-btn" onClick={() => g.newGame(g.player)}>
          New Game
        </button>
        <span className="ch-sep" />
        {sideBtn("w", "White")}
        {sideBtn("b", "Black")}
        <span className="ch-sep" />
        <button type="button" className="ch-btn" onClick={g.undo} disabled={!g.canUndo}>
          Undo
        </button>
        <label className="ch-level">
          <span className="ch-wide">Level</span>
          <select value={g.level} onChange={(e) => g.setLevel(e.target.value as Level)}>
            <option value="easy">Easy</option>
            <option value="normal">Normal</option>
            <option value="hard">Hard</option>
          </select>
        </label>
      </div>

      <div className="ch-main" ref={mainRef} data-layout={side ? "side" : "stack"}>
        {main && (
          <div className="ch-board-wrap" style={{ width: boardPx + FRAME, height: boardPx + FRAME }}>
            <Board
              cells={g.board}
              size={boardPx}
              flipped={g.player === "b"}
              selected={g.selected}
              targets={g.targets}
              lastMove={g.lastMove}
              checkSquare={g.checkSquare}
              reduced={reduced}
              onSquare={g.clickSquare}
            />
            {showOutcome && g.outcome && (
              <div className="ch-overlay">
                <div className="ch-dialog" role="alertdialog" aria-label={g.outcome.title}>
                  <div className="ch-dialog-title">
                    <span>Chess</span>
                  </div>
                  <div className="ch-dialog-body">
                    <img src={pieceUri(g.outcome.won === false ? (g.player === "w" ? "b" : "w") : g.player, "k")} alt="" width={32} height={32} />
                    <div>
                      <b>{g.outcome.title}</b>
                      <p>{g.outcome.detail}</p>
                    </div>
                  </div>
                  <div className="ch-dialog-actions">
                    <button type="button" className="ch-btn" onClick={() => g.newGame(g.player)}>
                      New Game
                    </button>
                    <button type="button" className="ch-btn" onClick={() => setDismissed(g.history.length)}>
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        {side && (
          <div style={{ width: panelW, height: boardPx + FRAME }}>
            <Panel history={g.history} player={g.player} />
          </div>
        )}
      </div>

      <div className="ch-statusbar">
        <div className="ch-field" role="status" aria-live="polite">
          {status}
        </div>
        <div className="ch-field ch-field-fixed">
          Move {Math.floor(g.history.length / 2) + 1}
        </div>
      </div>
    </div>
  );
}
