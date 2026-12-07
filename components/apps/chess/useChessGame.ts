// Game state for the Chess app: one chess.js instance (rules, history) plus
// the player's side, difficulty and the computer's turns.
import { Chess, type Color, type Square } from "chess.js";
import { useCallback, useMemo, useRef, useState } from "react";
import type { Level } from "./search";
import { useAi } from "./useAi";

const MIN_THINK_MS = 400;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type Outcome = { title: string; detail: string; won: boolean | null };

function outcomeOf(game: Chess, player: Color): Outcome | null {
  if (!game.isGameOver()) return null;
  if (game.isCheckmate()) {
    const won = game.turn() !== player;
    return { title: "Checkmate!", detail: won ? "You win. Nicely played." : "The computer wins this one.", won };
  }
  const detail = game.isStalemate()
    ? "Stalemate: no legal moves, but no check."
    : game.isThreefoldRepetition()
      ? "Draw by threefold repetition."
      : game.isInsufficientMaterial()
        ? "Draw: insufficient material."
        : game.isDrawByFiftyMoves()
          ? "Draw by the fifty-move rule."
          : "Draw.";
  return { title: game.isStalemate() ? "Stalemate" : "Draw", detail, won: null };
}

export function useChessGame() {
  const gameRef = useRef(new Chess());
  const [version, setVersion] = useState(0);
  const [player, setPlayer] = useState<Color>("w");
  const [level, setLevel] = useState<Level>("normal");
  const [thinking, setThinking] = useState(false);
  const [selected, setSelected] = useState<Square | null>(null);
  const epoch = useRef(0); // bumps on new game/undo so stale AI answers are dropped
  const levelRef = useRef(level);
  levelRef.current = level;
  const { think, cancel } = useAi();

  const bump = () => setVersion((v) => v + 1);
  const game = gameRef.current;

  const computerMove = useCallback(async () => {
    const g = gameRef.current;
    if (g.isGameOver()) return;
    const my = ++epoch.current;
    setThinking(true);
    const legal = g.moves({ verbose: true }).map((m) => m.lan);
    const [uci] = await Promise.all([think(g.fen(), levelRef.current, legal), sleep(MIN_THINK_MS)]);
    if (my !== epoch.current) return;
    setThinking(false);
    const mv = uci && legal.includes(uci) ? uci : legal[Math.floor(Math.random() * legal.length)];
    if (!mv) return;
    g.move({ from: mv.slice(0, 2), to: mv.slice(2, 4), promotion: mv[4] });
    bump();
  }, [think]);

  const newGame = useCallback(
    (side: Color) => {
      cancel();
      epoch.current++;
      gameRef.current = new Chess();
      setPlayer(side);
      setThinking(false);
      setSelected(null);
      bump();
      if (side === "b") void computerMove();
    },
    [cancel, computerMove],
  );

  const history = useMemo(() => game.history({ verbose: true }), [game, version]);
  const canUndo = history.length >= (player === "w" ? 1 : 2);

  const undo = useCallback(() => {
    const g = gameRef.current;
    if (!canUndo) return;
    cancel();
    epoch.current++;
    setThinking(false);
    g.undo();
    while (g.turn() !== player && g.history().length) g.undo();
    setSelected(null);
    bump();
  }, [canUndo, cancel, player]);

  const targets = useMemo(() => {
    if (!selected) return new Set<Square>();
    return new Set(game.moves({ square: selected, verbose: true }).map((m) => m.to));
  }, [game, selected, version]);

  const over = game.isGameOver();
  const myTurn = !over && !thinking && game.turn() === player;

  const clickSquare = useCallback(
    (sq: Square) => {
      const g = gameRef.current;
      if (!myTurn) return;
      if (selected && targets.has(sq)) {
        const piece = g.get(selected);
        const promo = piece?.type === "p" && (sq[1] === "8" || sq[1] === "1") ? "q" : undefined;
        g.move({ from: selected, to: sq, promotion: promo });
        setSelected(null);
        bump();
        void computerMove();
        return;
      }
      const p = g.get(sq);
      setSelected(p && p.color === player && sq !== selected ? sq : null);
    },
    [myTurn, selected, targets, player, computerMove],
  );

  const last = history[history.length - 1];
  let checkSquare: Square | null = null;
  if (game.inCheck()) {
    const turn = game.turn();
    checkSquare = game.findPiece({ type: "k", color: turn })[0] ?? null;
  }

  return {
    board: game.board(),
    history,
    player,
    level,
    setLevel,
    thinking,
    selected,
    setSelected,
    targets,
    lastMove: last ? { from: last.from, to: last.to } : null,
    checkSquare,
    inCheck: game.inCheck(),
    turn: game.turn(),
    outcome: outcomeOf(game, player),
    canUndo,
    myTurn,
    newGame,
    undo,
    clickSquare,
  };
}
