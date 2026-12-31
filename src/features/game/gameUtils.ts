import type { Board, MoveSymbol } from "../../types/Game";

export type Scores = { X: number; O: number };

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

export function getWinningLine(
    board: Board | null,
    winner: MoveSymbol | null,
): number[] {
    if (!board || !winner) {
        return [];
    }

    return (
        winningLines.find((line) =>
            line.every((location) => board[location] === winner),
        ) ?? []
    );
}

export function getRoundResult(board: Board) {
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

export function addRoundWin(scores: Scores, winner: MoveSymbol): Scores {
    return {
        ...scores,
        [winner]: scores[winner] + 1,
    };
}
