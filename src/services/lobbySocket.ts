import { Client, type IMessage, type StompSubscription } from "@stomp/stompjs";
import type { LobbyEvent } from "../types/Game";
import { normalizeLobbyCode } from "../util/apiUtil";

const BROKER_URL = import.meta.env.VITE_WS_URL;
const LOBBY_EVENT_TYPES = new Set<LobbyEvent["type"]>([
    "PLAYER_JOINED",
    "PLAYER_READY",
    "ROUND_STARTED",
    "MOVE_RECORDED",
    "ROUND_ENDED",
    "PLAY_AGAIN_VOTE",
    "LOBBY_CLOSED",
]);

export type LobbySocketHandlers = {
    onEvent: (event: LobbyEvent) => void;
    onError?: (error: Error) => void;
    onDisconnect?: (error: LobbyConnectionError) => void;
};

export class LobbyConnectionError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "LobbyConnectionError";
    }
}

export type LobbyConnection = {
    disconnect: () => Promise<void>;
};

type ConnectionState =
    | "connecting"
    | "connected"
    | "reporting-disconnect"
    | "disconnecting"
    | "disconnected";

function parseLobbyEvent(message: IMessage): LobbyEvent {
    const payload: unknown = JSON.parse(message.body);

    if (
        typeof payload !== "object" ||
        payload === null ||
        !("type" in payload) ||
        !("lobbycode" in payload) ||
        !("roundid" in payload) ||
        typeof payload.lobbycode !== "string" ||
        !(typeof payload.roundid === "string" || payload.roundid === null) ||
        typeof payload.type !== "string" ||
        !LOBBY_EVENT_TYPES.has(payload.type as LobbyEvent["type"])
    ) {
        throw new Error("Received an invalid lobby update.");
    }

    return payload as LobbyEvent;
}

export function connectToLobby(
    lobbyCode: string,
    playerid: string,
    { onEvent, onError, onDisconnect }: LobbySocketHandlers,
): Promise<LobbyConnection> {
    const normalizedLobbyCode = normalizeLobbyCode(lobbyCode);
    const client = new Client({
        webSocketFactory: () => new WebSocket(BROKER_URL),
        connectHeaders: { playerid },
        reconnectDelay: 3000,
        connectionTimeout: 10000,
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,
    });

    let subscription: StompSubscription | null = null;
    let connectionState: ConnectionState = "connecting";

    const connectPromise = new Promise<LobbyConnection>((resolve, reject) => {
        const failInitialConnection = (error: Error) => {
            if (connectionState === "connecting") {
                connectionState = "disconnected";
                void client.deactivate();
                reject(error);
                return;
            }
            if (connectionState !== "connected") {
                return;
            }
            connectionState = "reporting-disconnect";
            if (onDisconnect) {
                onDisconnect(new LobbyConnectionError(error.message));
            } else {
                connectionState = "disconnected";
                void client.deactivate();
            }
        };

        client.onConnect = () => {
            if (
                connectionState === "reporting-disconnect" ||
                connectionState === "disconnecting" ||
                connectionState === "disconnected"
            ) {
                return;
            }
            connectionState = "connected";
            subscription = client.subscribe(
                `/topic/lobbies/${encodeURIComponent(normalizedLobbyCode)}`,
                (message) => {
                    try {
                        const event = parseLobbyEvent(message);
                        if (event.lobbycode === normalizedLobbyCode) {
                            onEvent(event);
                        }
                    } catch (error) {
                        onError?.(
                            error instanceof Error
                                ? error
                                : new Error("Could not read lobby update."),
                        );
                    }
                },
            );

            resolve({
                disconnect: async () => {
                    if (
                        connectionState === "disconnecting" ||
                        connectionState === "disconnected"
                    ) {
                        return;
                    }
                    connectionState = "disconnecting";
                    subscription?.unsubscribe();
                    try {
                        await client.deactivate();
                    } finally {
                        connectionState = "disconnected";
                    }
                },
            });
        };

        client.onStompError = (frame) => {
            failInitialConnection(
                new LobbyConnectionError(
                    frame.headers.message || "The lobby connection failed.",
                ),
            );
        };

        client.onWebSocketError = () => {
            failInitialConnection(
                new LobbyConnectionError(
                    "Could not connect to the lobby updates.",
                ),
            );
        };

        client.onWebSocketClose = () => {
            if (
                connectionState === "connecting" ||
                connectionState === "connected"
            ) {
                failInitialConnection(
                    new LobbyConnectionError(
                        "The lobby updates connection was interrupted.",
                    ),
                );
            }
        };

        client.onHeartbeatLost = () => {
            if (
                connectionState === "connecting" ||
                connectionState === "connected"
            ) {
                failInitialConnection(
                    new LobbyConnectionError(
                        "The lobby updates connection was interrupted.",
                    ),
                );
            }
        };

        client.activate();
    });

    return connectPromise;
}
