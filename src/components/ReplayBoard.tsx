import { useEffect, useMemo, useState } from "react";
import { GameBoard } from "./GameBoard";
import type { Board, Move, MoveSymbol } from "../types/Game";
import "../styles/history.css";

type ReplayBoardProps = {
    moves: Move[];
    onMoveChange: (index: number | null) => void;
};

const winningLines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
];

function getResult(board: Board) {
    const winningLine = winningLines.find((line) =>
        line.every(
            (location) =>
                board[location] !== null && board[location] === board[line[0]],
        ),
    );

    if (winningLine) {
        return { winner: board[winningLine[0]] as MoveSymbol, winningLine };
    }
    if (board.every((mark) => mark !== null)) {
        return { winner: null, winningLine: [] };
    }
    return null;
}

export function ReplayBoard({ moves, onMoveChange }: ReplayBoardProps) {
    const [currentMove, setCurrentMove] = useState(0);
    const [isPlayingRequested, setIsPlayingRequested] = useState(true);
    const isPlaying = isPlayingRequested && currentMove < moves.length;

    useEffect(() => {
        if (!isPlaying) return;

        const timer = window.setTimeout(() => {
            const nextMove = currentMove + 1;
            setCurrentMove(nextMove);
            onMoveChange(nextMove > 0 ? nextMove - 1 : null);
        }, 2000);
        return () => window.clearTimeout(timer);
    }, [currentMove, isPlaying, onMoveChange]);

    const board = useMemo(() => {
        const nextBoard: Board = Array(9).fill(null) as Board;
        moves.slice(0, currentMove).forEach((move) => {
            if (move.location >= 0 && move.location < 9) {
                nextBoard[move.location] = move.symbol;
            }
        });
        return nextBoard;
    }, [currentMove, moves]);
    const result = getResult(board);

    const play = () => {
        if (currentMove >= moves.length) {
            setCurrentMove(0);
            onMoveChange(null);
        }
        setIsPlayingRequested(true);
    };

    const step = (amount: number) => {
        setIsPlayingRequested(false);
        const nextMove = Math.max(
            0,
            Math.min(moves.length, currentMove + amount),
        );
        setCurrentMove(nextMove);
        onMoveChange(nextMove === 0 ? null : nextMove - 1);
    };

    return (
        <div className="history-replay rounded-lg border border-dashed border-(--color-grid) p-4">
            <GameBoard
                board={board}
                disabled
                onMove={() => {}}
                yourSymbol={null}
                winningLine={result?.winningLine ?? []}
            />
            <p aria-live="polite" className="text-center">
                {result
                    ? result.winner
                        ? `${result.winner} wins!`
                        : "It's a draw!"
                    : `Move ${currentMove} of ${moves.length}`}
            </p>
            <div className="history-replay-controls">
                <button
                    className="rounded-lg border border-dashed border-(--color-text) px-4 py-2 disabled:opacity-50"
                    disabled={currentMove === 0}
                    onClick={() => step(-1)}
                    type="button"
                >
                    Previous
                </button>
                <button
                    className="rounded-lg border border-dashed border-(--color-text) px-4 py-2"
                    onClick={
                        isPlaying ? () => setIsPlayingRequested(false) : play
                    }
                    type="button"
                >
                    {isPlaying
                        ? "Pause"
                        : currentMove >= moves.length
                          ? "Replay"
                          : "Play"}
                </button>
                <button
                    className="rounded-lg border border-dashed border-(--color-text) px-4 py-2 disabled:opacity-50"
                    disabled={currentMove >= moves.length}
                    onClick={() => step(1)}
                    type="button"
                >
                    Next
                </button>
            </div>
        </div>
    );
}
