// The DOM cards shown over the playfield: title, pause, game over, help.
import React from "react";
import type { Status } from "./engine";

export type HelpPage = "controls" | "about";

type Props = {
  status: Status;
  help: HelpPage | null;
  score: number;
  hi: number;
  newHi: boolean;
  touch: boolean;
  onPlay: () => void;
  onCloseHelp: () => void;
};

export function Screens({ status, help, score, hi, newHi, touch, onPlay, onCloseHelp }: Props) {
  if (help) {
    return (
      <div className="sn-overlay" onPointerDown={(e) => e.stopPropagation()}>
        <div className="sn-card" role="dialog" aria-label={help === "about" ? "About Snake.exe" : "Controls"}>
          {help === "about" ? (
            <>
              <div className="sn-title">SNAKE.EXE</div>
              <p>Version 1.0 for MateffyOS</p>
              <p className="sn-dim">Eat cherries, grow long, don&apos;t bite yourself. Every fifth cherry drops a golden star: grab it before it fades.</p>
            </>
          ) : (
            <>
              <div className="sn-title">CONTROLS</div>
              <table>
                <tbody>
                  <tr><td>Arrows / WASD</td><td>steer</td></tr>
                  <tr><td>Swipe / d-pad</td><td>steer (touch)</td></tr>
                  <tr><td>Space / P</td><td>pause</td></tr>
                  <tr><td>F2 / Enter</td><td>new game</td></tr>
                </tbody>
              </table>
            </>
          )}
          <button type="button" className="sn-btn" onClick={onCloseHelp}>
            OK
          </button>
        </div>
      </div>
    );
  }
  if (status === "playing") return null;

  const start = touch ? "Swipe or tap to start" : "Press an arrow key to start";
  return (
    <div className="sn-overlay">
      <div className="sn-card" role="status">
        {status === "ready" && (
          <>
            <div className="sn-title">SNAKE.EXE</div>
            <p>{start}</p>
            <p className="sn-dim">High score: {hi}</p>
          </>
        )}
        {status === "paused" && (
          <>
            <div className="sn-title">PAUSED</div>
            <p>{touch ? "Tap to resume" : "Press Space to resume"}</p>
          </>
        )}
        {status === "over" && (
          <>
            <div className="sn-title">GAME OVER</div>
            <p>
              Score <span className="sn-hot">{score}</span>
            </p>
            <p className={newHi ? "sn-hot" : "sn-dim"}>{newHi ? "New high score!" : `High score: ${hi}`}</p>
            <button
              type="button"
              className="sn-btn"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onPlay}
            >
              Play again
            </button>
          </>
        )}
      </div>
    </div>
  );
}
