import { ClickableLobbyCode } from "../../components/ClickableLobbyCode";
import type { LobbySession } from "../../types/Session";
import { GameFeature } from "../game/GameFeature";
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
    playerVotedToEnd: boolean;
    onCopy: () => void;
    onCopyError: () => void;
    onReady: () => void;
    onMove: (location: number) => void;
    onPlayAgain: () => void;
    onEndLobby: () => void;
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
    playerVotedToEnd,
    onCopy,
    onCopyError,
    onReady,
    onMove,
    onPlayAgain,
    onEndLobby,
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
    const status =
        lobby.isClosed || snapshot.state === "CLOSED"
            ? "The lobby has ended."
            : snapshot.state === "PLAYING"
              ? yourTurn
                  ? "Your turn."
                  : snapshot.turn
                    ? `${snapshot.turn}'s turn.`
                    : "Round complete."
              : snapshot.state === "ROUND_ENDED"
                ? snapshot.draw
                    ? "The round is a draw."
                    : `${snapshot.winner} wins this round.`
                : player?.ready
                  ? "You are ready. Waiting for the other player."
                  : opponentReady
                    ? lobby.role === "PLAYER"
                        ? `${opponentPlayerId ?? "The other player"} is ready. Ready when you are.`
                        : `${opponentPlayerId ?? "The other player"} is ready. Waiting for the other player.`
                    : snapshot.players.filter((item) => item.role === "PLAYER")
                            .length < 2
                      ? (lobby.lastEvent ?? "Waiting for the other player.")
                      : lobby.role === "PLAYER"
                        ? "Both players are here. Ready when you are."
                        : "Both players are here. Waiting for them to ready up.";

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
                    <GameFeature
                        disabled={Boolean(pendingMessage) || isMovePending}
                        lobby={lobby}
                        onEndLobby={onEndLobby}
                        onMove={onMove}
                        onPlayAgain={onPlayAgain}
                        opponentPlayerId={opponentPlayerId}
                        opponentVotedToPlayAgain={opponentVotedToPlayAgain}
                        playerVotedToEnd={playerVotedToEnd}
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
