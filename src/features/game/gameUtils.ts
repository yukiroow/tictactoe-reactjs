import type { MoveSymbol } from "../../types/Game";

export type Scores = { X: number; O: number };

export function addRoundWin(scores: Scores, winner: MoveSymbol): Scores {
    return {
        ...scores,
        [winner]: scores[winner] + 1,
    };
}
