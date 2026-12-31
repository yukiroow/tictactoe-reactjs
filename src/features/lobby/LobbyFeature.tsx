import { ClickableLobbyCode } from "../../components/ClickableLobbyCode";
import type { LobbySession } from "../../types/Session";
import { Game } from "../game/Game";
import { getWinningLine } from "./lobbyUtils";

type LobbyFeatureProps = {
    lobby: LobbySession;
    scores: { X: number; O: number };
    pendingMessage: string | null;
    isMovePending: boolean;
    opponentPlayerId: string | null;
    opponentReady: boolean;
    opponentVotedToPlayAgain: boolean;
    playerVotedToPlayAgain: boolean;
    onCopy: () => void;
    onCopyError: () => void;
    onReady: () => void;
    onMove: (location: number) => void;
    onPlayAgain: () => void;
    onLeave: () => void;
};

export function LobbyFeature({
    lobby,
    scores,
    pendingMessage,
    isMovePending,
    opponentPlayerId,
    opponentReady,
    opponentVotedToPlayAgain,
    playerVotedToPlayAgain,
    onCopy,
    onCopyError,
    onReady,
    onMove,
    onPlayAgain,
    onLeave,
}: LobbyFeatureProps) {
    const { snapshot } = lobby;
    const player = snapshot.players.find(
        (item) => item.playerid === lobby.playerid,
    );
    const yourTurn =
        player?.role === "PLAYER" &&
        player.symbol !== null &&
        snapshot.turn === player.symbol;
    const winningLine = getWinningLine(snapshot);
    let status: string;

    if (lobby.isClosed || snapshot.state === "CLOSED") {
        status = "The lobby has ended.";
    } else if (snapshot.state === "PLAYING") {
        if (yourTurn) {
            status = "Your turn.";
        } else if (snapshot.turn) {
            status = `${snapshot.turn}'s turn.`;
        } else {
            status = "Round complete.";
        }
    } else if (snapshot.state === "ROUND_ENDED") {
        status = snapshot.draw
            ? "The round is a draw."
            : `${snapshot.winner} wins this round.`;
    } else if (player?.ready) {
        status = "You are ready. Waiting for the other player.";
    } else if (opponentReady) {
        const opponent = opponentPlayerId ?? "The other player";
        status =
            lobby.role === "PLAYER"
                ? `${opponent} is ready. Ready when you are.`
                : `${opponent} is ready. Waiting for the other player.`;
    } else {
        const playerCount = snapshot.players.filter(
            (item) => item.role === "PLAYER",
        ).length;

        if (playerCount < 2) {
            status = lobby.lastEvent ?? "Waiting for the other player.";
        } else if (lobby.role === "PLAYER") {
            status = "Both players are here. Ready when you are.";
        } else {
            status = "Both players are here. Waiting for them to ready up.";
        }
    }

    return (
        <>
            <h1 className="text-center font-display text-4xl sm:text-5xl">
                {lobby.isClosed || snapshot.state === "CLOSED"
                    ? "Lobby Closed"
                    : "Lobby"}
            </h1>
            <ClickableLobbyCode
                code={lobby.lobbyCode}
                onCopied={onCopy}
                onCopyError={onCopyError}
            />
            <div className="flex flex-col items-center gap-3 text-center">
                <p>
                    You joined as{" "}
                    {lobby.role === "SPECTATOR"
                        ? "a spectator"
                        : (player?.symbol ?? "a player")}
                    .
                </p>
                <p aria-live="polite">{status}</p>
            </div>
            {snapshot.state !== "CLOSED" && (
                <>
                    <Game
                        disabled={Boolean(pendingMessage) || isMovePending}
                        lobby={lobby}
                        onMove={onMove}
                        onPlayAgain={onPlayAgain}
                        opponentPlayerId={opponentPlayerId}
                        opponentVotedToPlayAgain={opponentVotedToPlayAgain}
                        playerVotedToPlayAgain={playerVotedToPlayAgain}
                        scores={scores}
                        winningLine={winningLine}
                        yourSymbol={player?.symbol ?? null}
                    />
                    {lobby.role === "PLAYER" &&
                        (snapshot.state === "WAITING" ||
                            snapshot.state === "READY") &&
                        !player?.ready && (
                            <button
                                className="menu-button h-16 w-full"
                                disabled={Boolean(pendingMessage)}
                                onClick={onReady}
                                type="button"
                            >
                                Ready to Play
                            </button>
                        )}
                </>
            )}
            <button
                className="menu-button leave-lobby-button h-16 w-full"
                disabled={Boolean(pendingMessage)}
                onClick={onLeave}
                type="button"
            >
                Leave Lobby
            </button>
        </>
    );
}
