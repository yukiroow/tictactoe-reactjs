import { useState } from "react";
import type { CSSProperties } from "react";
import type { Board, MoveSymbol } from "../types/Game";
import "../styles/game.css";

type GameBoardProps = {
    board: Board;
    winningLine: number[];
    disabled: boolean;
    yourSymbol: MoveSymbol | null;
    onMove: (location: number) => void;
};

type MarkAssets = {
    X: string;
    O: string;
};

function randomMark(prefix: "x" | "o"): string {
    const variation = Math.floor(Math.random() * 3) + 1;
    return `/game/${prefix}-move-${variation}.svg`;
}

function randomizeCellMarks(): MarkAssets[] {
    return Array.from({ length: 9 }, () => ({
        X: randomMark("x"),
        O: randomMark("o"),
    }));
}

export function GameBoard({
    board,
    winningLine,
    disabled,
    yourSymbol,
    onMove,
}: GameBoardProps) {
    const [markAssets] = useState(randomizeCellMarks);
    const [hoverMarks] = useState(() => ({
        X: randomMark("x"),
        O: randomMark("o"),
    }));
    const hoverMark = hoverMarks[yourSymbol ?? "X"];

    return (
        <div
            aria-label="Tic Tac Toe board"
            className="game-board"
            role="group"
            style={
                {
                    "--hover-mark": `url("${hoverMark}")`,
                } as CSSProperties
            }
        >
            {board.map((mark, location) => {
                const asset = mark ? markAssets[location][mark] : null;
                return (
                    <button
                        aria-label={`Board cell ${location + 1}${mark ? `: ${mark}` : ""}`}
                        className={`game-tile${mark ? " occupied" : ""}`}
                        disabled={disabled || Boolean(mark)}
                        key={location}
                        onClick={() => onMove(location)}
                        type="button"
                    >
                        {asset && (
                            <span
                                aria-hidden="true"
                                className={`game-tile-mark${winningLine.includes(location) ? " is-winning" : ""}`}
                                style={{
                                    maskImage: `url("${asset}")`,
                                    WebkitMaskImage: `url("${asset}")`,
                                }}
                            />
                        )}
                    </button>
                );
            })}
        </div>
    );
}
