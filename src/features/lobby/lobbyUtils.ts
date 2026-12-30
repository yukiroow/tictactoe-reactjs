import type { LobbyEvent, LobbySnapshot } from "../../types/Game";

export function getLobbyEventMessage(event: LobbyEvent): string | null {
    if (event.type === "PLAYER_JOINED") {
        return event.role === "SPECTATOR"
            ? `${event.playerid} joined as a spectator.`
            : "The other player joined the lobby.";
    }
    if (event.type === "LOBBY_CLOSED") return "The lobby has been closed.";
    return null;
}

export function updateSnapshotFromEvent(
    snapshot: LobbySnapshot,
    event: LobbyEvent,
): LobbySnapshot {
    if (event.type === "PLAYER_JOINED") {
        if (
            snapshot.players.some(
                (player) => player.playerid === event.playerid,
            )
        ) {
            return snapshot;
        }
        return {
            ...snapshot,
            players: [
                ...snapshot.players,
                {
                    playerid: event.playerid,
                    role: event.role,
                    slot: event.slot,
                    ready: false,
                    playagainvote: false,
                    endgamevote: false,
                    symbol: null,
                },
            ],
        };
    }

    if (event.type === "PLAYER_READY") {
        return {
            ...snapshot,
            players: snapshot.players.map((player) =>
                player.playerid === event.playerid
                    ? { ...player, ready: event.ready }
                    : player,
            ),
        };
    }

    if (event.type === "ROUND_STARTED") {
        return {
            ...snapshot,
            state: "PLAYING",
            players: snapshot.players.map((player) => ({
                ...player,
                symbol:
                    event.players.find(
                        (roundPlayer) =>
                            roundPlayer.playerid === player.playerid,
                    )?.symbol ?? null,
            })),
            roundid: event.roundid,
            board: event.board,
            turn: event.turn,
            roundstate: "ACTIVE",
            winner: null,
            draw: false,
        };
    }

    if (event.type === "MOVE_RECORDED") {
        return {
            ...snapshot,
            state: event.roundstate === "COMPLETED" ? "ROUND_ENDED" : "PLAYING",
            roundid: event.roundid,
            board: event.board,
            turn: event.turn,
            roundstate: event.roundstate,
        };
    }

    if (event.type === "ROUND_ENDED") {
        return {
            ...snapshot,
            state: "ROUND_ENDED",
            roundid: event.roundid,
            board: event.board,
            turn: null,
            roundstate: "COMPLETED",
            winner: event.winner,
            draw: event.draw,
        };
    }

    if (event.type === "PLAY_AGAIN_VOTE" || event.type === "END_GAME_VOTE") {
        return {
            ...snapshot,
            players: snapshot.players.map((player) =>
                player.playerid === event.playerid
                    ? event.type === "PLAY_AGAIN_VOTE"
                        ? { ...player, playagainvote: event.voted }
                        : { ...player, endgamevote: event.voted }
                    : player,
            ),
        };
    }

    return snapshot;
}

export function getWinningLine(snapshot: LobbySnapshot): number[] {
    if (!snapshot.board || !snapshot.winner) return [];

    const lines = [
        [0, 1, 2],
        [3, 4, 5],
        [6, 7, 8],
        [0, 3, 6],
        [1, 4, 7],
        [2, 5, 8],
        [0, 4, 8],
        [2, 4, 6],
    ];

    return (
        lines.find((line) =>
            line.every(
                (location) => snapshot.board?.[location] === snapshot.winner,
            ),
        ) ?? []
    );
}
