import { GameBoard } from "../../components/GameBoard";
import { Scoreboard } from "../../components/Scoreboard";
import type { LobbySession } from "../../types/Session";
import type { MoveSymbol } from "../../types/Game";

type GameFeatureProps = {
    lobby: LobbySession;
    yourSymbol: MoveSymbol | null;
    scores: { X: number; O: number };
    winningLine: number[];
    disabled: boolean;
    opponentVotedToPlayAgain: boolean;
    opponentPlayerId: string | null;
    playerVotedToPlayAgain: boolean;
    playerVotedToEnd: boolean;
    onMove: (location: number) => void;
    onPlayAgain: () => void;
    onEndLobby: () => void;
};

export function GameFeature({
    lobby,
    yourSymbol,
    scores,
    winningLine,
    disabled,
    opponentVotedToPlayAgain,
    opponentPlayerId,
    playerVotedToPlayAgain,
    playerVotedToEnd,
    onMove,
    onPlayAgain,
    onEndLobby,
}: GameFeatureProps) {
    const isPlayer = lobby.role === "PLAYER";
    const snapshot = lobby.snapshot;
    const player = snapshot.players.find(
        (item) => item.playerid === lobby.playerid,
    );
    const yourTurn =
        player?.symbol !== null && snapshot.turn === player?.symbol;

    return (
        <>
            {snapshot.board && (
                <>
                    <Scoreboard scores={scores} yourSymbol={yourSymbol} />
                    <GameBoard
                        board={snapshot.board}
                        disabled={
                            disabled ||
                            snapshot.roundstate !== "ACTIVE" ||
                            !yourTurn ||
                            !isPlayer
                        }
                        onMove={onMove}
                        yourSymbol={yourSymbol}
                        winningLine={winningLine}
                    />
                </>
            )}
            {isPlayer && snapshot.state === "ROUND_ENDED" && (
                <div className="flex w-full flex-col gap-2">
                    {(opponentVotedToPlayAgain || playerVotedToPlayAgain) && (
                        <p
                            aria-live="polite"
                            className="text-center text-[1.4rem]"
                        >
                            {opponentVotedToPlayAgain
                                ? `${opponentPlayerId ?? "Your opponent"} voted to play again.`
                                : "Your rematch vote is sent. Waiting for the other player."}
                        </p>
                    )}
                    <div className="flex w-full flex-col gap-3 sm:flex-row">
                        <button
                            className="menu-button h-16 w-full"
                            disabled={disabled || playerVotedToPlayAgain}
                            onClick={onPlayAgain}
                            type="button"
                        >
                            {playerVotedToPlayAgain
                                ? "Rematch vote sent"
                                : opponentVotedToPlayAgain
                                  ? "Accept Rematch"
                                  : "Play Again"}
                        </button>
                        <button
                            className="menu-button h-16 w-full"
                            disabled={disabled || playerVotedToEnd}
                            onClick={onEndLobby}
                            type="button"
                        >
                            {playerVotedToEnd ? "End vote sent" : "End Lobby"}
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
