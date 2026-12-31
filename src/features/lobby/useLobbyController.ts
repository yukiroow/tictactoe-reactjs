import { useEffect, useRef, useState } from "react";
import { addRoundWin } from "../game/gameUtils";
import type { EntryMode } from "../../types/entryTypes";
import {
    closeLobbySession as closeLobbySessionAction,
    enterLobbySession,
    leaveLobbySession,
} from "./lobbyActions";
import {
    getLobbyEventMessage,
    updateSnapshotFromEvent,
} from "./lobbyUtils";
import type { ApiService } from "../../services/api";
import type { LobbyConnection } from "../../services/lobbySocket";
import type { LobbyEvent, LobbySnapshot, MoveSymbol } from "../../types/Game";
import type { LobbySession } from "../../types/Session";
import type { Screen } from "../../types/Screen";
import { clearActiveLobbyCode, getSavedPlayerId } from "../../util/sessionStorage";
import { normalizeLobbyCode } from "../../util/apiUtil";
import { normalizeUsername } from "../../util/playerUtil";
import { isServerUnavailable } from "../../util/errorUtil";

type UseLobbyControllerOptions = {
    api: ApiService;
    playerName: string;
    lobbyCodeInput: string[];
    setPlayerName: (playerName: string) => void;
    setScreen: (screen: Screen | ((current: Screen) => Screen)) => void;
    setToast: (message: string | null) => void;
    onDisconnected: () => void;
};

export function useLobbyController({
    api,
    playerName,
    lobbyCodeInput,
    setPlayerName,
    setScreen,
    setToast,
    onDisconnected,
}: UseLobbyControllerOptions) {
    const [activeLobby, setActiveLobby] = useState<LobbySession | null>(null);
    const [scores, setScores] = useState({ X: 0, O: 0 });
    const [finalScores, setFinalScores] = useState<{
        X: number;
        O: number;
    } | null>(null);
    const [pendingMessage, setPendingMessage] = useState<string | null>(null);
    const [isMovePending, setIsMovePending] = useState(false);
    const connectionRef = useRef<LobbyConnection | null>(null);
    const closingLobbyRef = useRef<string | null>(null);
    const countedRoundsRef = useRef(new Set<string>());
    const scoresRef = useRef({ X: 0, O: 0 });

    useEffect(() => {
        return () => {
            void connectionRef.current?.disconnect();
        };
    }, []);

    const returnToMenuAfterDisconnect = () => {
        void connectionRef.current?.disconnect().catch(() => {});
        connectionRef.current = null;
        closingLobbyRef.current = null;
        clearActiveLobbyCode();
        setActiveLobby(null);
        setScreen("menu");
        onDisconnected();
        setFinalScores(null);
        setPendingMessage(null);
        setIsMovePending(false);
        setToast("The server connection was lost. You were returned to the menu.");
    };

    const recordRoundResult = (
        roundId: string | null,
        winner: MoveSymbol | null,
        draw: boolean | null,
    ) => {
        if (
            !roundId ||
            !winner ||
            draw ||
            countedRoundsRef.current.has(roundId)
        ) {
            return;
        }
        countedRoundsRef.current.add(roundId);
        const nextScores = addRoundWin(scoresRef.current, winner);
        scoresRef.current = nextScores;
        setScores(nextScores);
    };

    const closeLobbySession = async (lobbyCode: string) => {
        if (closingLobbyRef.current === lobbyCode) {
            return;
        }
        closingLobbyRef.current = lobbyCode;
        setPendingMessage("Closing lobby...");

        await closeLobbySessionAction(
            api,
            lobbyCode,
            getSavedPlayerId(),
            connectionRef.current,
        );
        connectionRef.current = null;
        setActiveLobby((current) =>
            current?.lobbyCode === lobbyCode ? null : current,
        );
        setScreen((current) => (current === "lobby" ? "menu" : current));
        setFinalScores(scoresRef.current);
        setPendingMessage(null);
        setToast("The lobby has been closed.");
    };

    const handleLobbyEvent = (event: LobbyEvent) => {
        const message = getLobbyEventMessage(event);
        if (event.type === "ROUND_ENDED") {
            recordRoundResult(event.roundid, event.winner, event.draw);
        }
        if (
            event.type === "LOBBY_CLOSED" &&
            closingLobbyRef.current !== event.lobbycode
        ) {
            void closeLobbySession(event.lobbycode);
        }
        setActiveLobby((current) => {
            if (!current || current.lobbyCode !== event.lobbycode) {
                return current;
            }
            return {
                ...current,
                snapshot: updateSnapshotFromEvent(current.snapshot, event),
                lastEvent: message ?? current.lastEvent,
                isClosed: event.type === "LOBBY_CLOSED" || current.isClosed,
            };
        });
    };

    const applySnapshot = (lobbyCode: string, snapshot: LobbySnapshot) => {
        if (snapshot.roundstate === "COMPLETED") {
            recordRoundResult(snapshot.roundid, snapshot.winner, snapshot.draw);
        }
        setActiveLobby((current) =>
            current?.lobbyCode === lobbyCode ? { ...current, snapshot } : current,
        );
    };

    const performSnapshotAction = async (
        message: string,
        action: () => Promise<LobbySnapshot>,
    ) => {
        if (!activeLobby || pendingMessage) {
            return;
        }
        const lobbyCode = activeLobby.lobbyCode;
        setPendingMessage(message);
        try {
            applySnapshot(lobbyCode, await action());
        } catch (error) {
            if (isServerUnavailable(error)) {
                returnToMenuAfterDisconnect();
                return;
            }
            setToast(
                error instanceof Error
                    ? error.message
                    : "The game action failed. Please try again.",
            );
        } finally {
            setPendingMessage(null);
        }
    };

    const readyToPlay = () => {
        if (!activeLobby) {
            return;
        }
        void performSnapshotAction("Getting ready...", () =>
            api.readyLobby(activeLobby.lobbyCode, activeLobby.playerid),
        );
    };

    const submitMove = async (location: number) => {
        if (!activeLobby?.snapshot.roundid || pendingMessage || isMovePending) {
            return;
        }

        const { lobbyCode, playerid, snapshot } = activeLobby;
        const roundId = snapshot.roundid;
        if (!roundId) {
            return;
        }
        setIsMovePending(true);
        try {
            applySnapshot(
                lobbyCode,
                await api.makeMove(lobbyCode, playerid, roundId, location),
            );
        } catch (error) {
            if (isServerUnavailable(error)) {
                returnToMenuAfterDisconnect();
                return;
            }
            setToast(
                error instanceof Error
                    ? error.message
                    : "Could not submit the move. Please try again.",
            );
        } finally {
            setIsMovePending(false);
        }
    };

    const votePlayAgain = () => {
        if (!activeLobby) {
            return;
        }
        void performSnapshotAction("Sending rematch vote...", () =>
            api.votePlayAgain(activeLobby.lobbyCode, activeLobby.playerid),
        );
    };

    const enterLobby = async (mode: EntryMode) => {
        const playerid = normalizeUsername(playerName);
        if (!playerid) {
            setToast(
                "Use 1–64 letters, numbers, underscores, or hyphens for your name.",
            );
            return;
        }

        const lobbyCode =
            mode === "joinLobby"
                ? normalizeLobbyCode(lobbyCodeInput.join("").trim())
                : "";
        if (mode === "joinLobby" && !/^[A-Za-z0-9]{6}$/.test(lobbyCode)) {
            setToast("Enter a six-character lobby code.");
            return;
        }

        setPendingMessage(
            mode === "createLobby" ? "Creating lobby..." : "Joining lobby...",
        );
        try {
            const { session, connection } = await enterLobbySession({
                mode,
                playerid,
                lobbyCode,
                api,
                handlers: {
                    onEvent: handleLobbyEvent,
                    onError: (error) => setToast(error.message),
                    onDisconnect: returnToMenuAfterDisconnect,
                },
            });

            connectionRef.current = connection;
            closingLobbyRef.current = null;
            countedRoundsRef.current.clear();
            scoresRef.current = { X: 0, O: 0 };
            setScores({ X: 0, O: 0 });
            setActiveLobby(session);
            setFinalScores(null);
            setPlayerName(playerid);
            setScreen("lobby");

            if (session.role === "SPECTATOR") {
                setToast("The lobby is full. You joined as a spectator.");
            }
        } catch (error) {
            if (isServerUnavailable(error)) {
                returnToMenuAfterDisconnect();
                return;
            }
            setToast(
                error instanceof Error
                    ? error.message
                    : "Could not join the lobby. Please try again.",
            );
        } finally {
            setPendingMessage(null);
        }
    };

    const leaveLobby = async () => {
        if (!activeLobby) {
            setScreen("menu");
            return;
        }

        closingLobbyRef.current = activeLobby.lobbyCode;
        setPendingMessage("Leaving lobby...");
        try {
            await leaveLobbySession(api, activeLobby, connectionRef.current);
            connectionRef.current = null;
            setActiveLobby(null);
            setScreen("menu");
            setFinalScores(scoresRef.current);
            setToast("You left the lobby.");
        } catch (error) {
            if (isServerUnavailable(error)) {
                returnToMenuAfterDisconnect();
                return;
            }
            if (!activeLobby.isClosed) {
                closingLobbyRef.current = null;
            }
            setToast(
                error instanceof Error
                    ? error.message
                    : "Could not leave the lobby. Please try again.",
            );
        } finally {
            setPendingMessage(null);
        }
    };

    return {
        activeLobby,
        scores,
        finalScores,
        setFinalScores,
        pendingMessage,
        isMovePending,
        readyToPlay,
        submitMove,
        votePlayAgain,
        enterLobby,
        leaveLobby,
    };
}
