import { useEffect, useRef, useState, type FormEvent } from "react";
import { ClickableLobbyCode } from "./components/ClickableLobbyCode";
import { FinalScoreModal } from "./components/FinalScoreModal";
import { GameBoard } from "./components/GameBoard";
import { HistoryPage } from "./components/HistoryPage";
import { LobbyCodeInput } from "./components/LobbyCodeInput";
import { Modal } from "./components/Modal";
import { Scoreboard } from "./components/Scoreboard";
import { Spinner } from "./components/Spinner";
import { ThemeSwitcher } from "./components/ThemeSwitcher";
import { Toast } from "./components/Toast";
import { ApiError } from "./hooks/useApiRequest";
import { useApi } from "./services/api";
import type { LobbyConnection } from "./services/lobbySocket";
import { connectToLobby } from "./services/lobbySocket";
import type { LobbyEvent, LobbySnapshot, MoveSymbol } from "./types/Game";
import type { LobbySession } from "./types/Session";
import type { Screen, Theme } from "./types/Screen";
import { getSavedTheme } from "./util/themeUtil";
import {
    clearLobbySession,
    getSavedLobbyCode,
    getSavedPlayerId,
    saveLobbySession,
    savePlayerId,
} from "./util/sessionStorage";
import "./styles/background.css";
import "./styles/lobby.css";
import "./styles/title.css";

type EntryMode = "createLobby" | "joinLobby";

const reservedUsernames = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i;

function normalizeUsername(value: string): string | null {
    const username = value.trim().toLowerCase();
    if (
        !/^[a-z0-9_-]{1,64}$/.test(username) ||
        reservedUsernames.test(username)
    ) {
        return null;
    }
    return username;
}

function getLobbyEventMessage(event: LobbyEvent): string | null {
    if (event.type === "PLAYER_JOINED") {
        return event.role === "SPECTATOR"
            ? `${event.playerid} joined as a spectator.`
            : "The other player joined the lobby.";
    }
    if (event.type === "LOBBY_CLOSED") return "The lobby has been closed.";
    return null;
}

function updateSnapshotFromEvent(
    snapshot: LobbySnapshot,
    event: LobbyEvent,
): LobbySnapshot {
    if (event.type === "PLAYER_JOINED") {
        if (snapshot.players.some((player) => player.playerid === event.playerid)) {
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
                    event.players.find((roundPlayer) =>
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

function getWinningLine(snapshot: LobbySnapshot): number[] {
    if (!snapshot.board || !snapshot.winner) return [];

    const lines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6],
    ];

    return lines.find((line) =>
        line.every((location) => snapshot.board?.[location] === snapshot.winner),
    ) ?? [];
}

function App() {
    const api = useApi();
    const [screen, setScreen] = useState<Screen>("title");
    const [theme, setTheme] = useState<Theme>(getSavedTheme);
    const [playerName, setPlayerName] = useState(getSavedPlayerId);
    const [lobbyCodeInput, setLobbyCodeInput] = useState<string[]>(
        Array(6).fill(""),
    );
    const [activeLobby, setActiveLobby] = useState<LobbySession | null>(null);
    const [scores, setScores] = useState({ X: 0, O: 0 });
    const [finalScores, setFinalScores] = useState<{
        X: number;
        O: number;
    } | null>(null);
    const [isHelpOpen, setIsHelpOpen] = useState(false);
    const [toast, setToast] = useState<string | null>(null);
    const [pendingMessage, setPendingMessage] = useState<string | null>(null);
    const [isMovePending, setIsMovePending] = useState(false);
    const connectionRef = useRef<LobbyConnection | null>(null);
    const closingLobbyRef = useRef<string | null>(null);
    const countedRoundsRef = useRef(new Set<string>());
    const scoresRef = useRef({ X: 0, O: 0 });

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        localStorage.setItem("data-theme", theme);
    }, [theme]);

    useEffect(() => {
        const handleKeyboard = (event: KeyboardEvent) => {
            if (isHelpOpen || finalScores || pendingMessage) return;

            if (screen === "title" && event.key === "Enter") {
                setScreen("menu");
            } else if (screen === "menu" && event.key === "Escape") {
                setScreen("title");
            } else if (
                (screen === "createLobby" ||
                    screen === "joinLobby" ||
                    screen === "history") &&
                event.key === "Escape"
            ) {
                setScreen("menu");
            }
        };

        window.addEventListener("keydown", handleKeyboard);
        return () => window.removeEventListener("keydown", handleKeyboard);
    }, [finalScores, isHelpOpen, pendingMessage, screen]);

    useEffect(() => {
        return () => {
            void connectionRef.current?.disconnect();
        };
    }, []);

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
            if (!current || current.lobbyCode !== event.lobbycode)
                return current;
            return {
                ...current,
                snapshot: updateSnapshotFromEvent(current.snapshot, event),
                lastEvent: message ?? current.lastEvent,
                isClosed: event.type === "LOBBY_CLOSED" || current.isClosed,
            };
        });
    };

    const recordRoundResult = (
        roundId: string | null,
        winner: MoveSymbol | null,
        draw: boolean | null,
    ) => {
        if (!roundId || !winner || draw || countedRoundsRef.current.has(roundId)) {
            return;
        }
        countedRoundsRef.current.add(roundId);
        const nextScores = {
            ...scoresRef.current,
            [winner]: scoresRef.current[winner] + 1,
        };
        scoresRef.current = nextScores;
        setScores(nextScores);
    };

    const applySnapshot = (lobbyCode: string, snapshot: LobbySnapshot) => {
        if (snapshot.roundstate === "COMPLETED") {
            recordRoundResult(snapshot.roundid, snapshot.winner, snapshot.draw);
        }
        setActiveLobby((current) =>
            current?.lobbyCode === lobbyCode
                ? { ...current, snapshot }
                : current,
        );
    };

    const performSnapshotAction = async (
        message: string,
        action: () => Promise<LobbySnapshot>,
    ) => {
        if (!activeLobby || pendingMessage) return;
        const lobbyCode = activeLobby.lobbyCode;
        setPendingMessage(message);
        try {
            applySnapshot(lobbyCode, await action());
        } catch (error) {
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
        if (!activeLobby) return;
        void performSnapshotAction("Getting ready...", () =>
            api.readyLobby(activeLobby.lobbyCode, activeLobby.playerid),
        );
    };

    const submitMove = async (location: number) => {
        if (
            !activeLobby?.snapshot.roundid ||
            pendingMessage ||
            isMovePending
        ) {
            return;
        }

        const { lobbyCode, playerid, snapshot } = activeLobby;
        const roundId = snapshot.roundid;
        if (!roundId) return;
        setIsMovePending(true);
        try {
            applySnapshot(
                lobbyCode,
                await api.makeMove(
                    lobbyCode,
                    playerid,
                    roundId,
                    location,
                ),
            );
        } catch (error) {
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
        if (!activeLobby) return;
        void performSnapshotAction("Sending rematch vote...", () =>
            api.votePlayAgain(activeLobby.lobbyCode, activeLobby.playerid),
        );
    };

    const voteEndLobby = async () => {
        if (!activeLobby || pendingMessage) return;

        const { lobbyCode, playerid } = activeLobby;
        closingLobbyRef.current = lobbyCode;
        setPendingMessage("Sending end vote...");

        try {
            const snapshot = await api.voteEndLobby(lobbyCode, playerid);
            applySnapshot(lobbyCode, snapshot);

            try {
                await api.leaveLobby(lobbyCode, playerid);
            } catch (error) {
                if (!(error instanceof ApiError) || error.status !== 404) {
                    throw error;
                }
            }

            await connectionRef.current?.disconnect();
            connectionRef.current = null;
            clearLobbySession();
            setActiveLobby(null);
            setScreen("menu");
            setFinalScores(scoresRef.current);
            setToast("The lobby has ended.");
        } catch (error) {
            closingLobbyRef.current = null;
            setToast(
                error instanceof Error
                    ? error.message
                    : "Could not end the lobby. Please try again.",
            );
        } finally {
            setPendingMessage(null);
        }
    };

    const closeLobbySession = async (lobbyCode: string) => {
        if (closingLobbyRef.current === lobbyCode) return;
        closingLobbyRef.current = lobbyCode;
        setPendingMessage("Closing lobby...");

        const playerid = getSavedPlayerId();
        if (playerid) {
            await api.leaveLobby(lobbyCode, playerid).catch(() => {});
        }

        await connectionRef.current?.disconnect().catch(() => {});
        connectionRef.current = null;
        if (getSavedLobbyCode() === lobbyCode) clearLobbySession();
        setActiveLobby((current) =>
            current?.lobbyCode === lobbyCode ? null : current,
        );
        setScreen((current) => (current === "lobby" ? "menu" : current));
        setFinalScores(scoresRef.current);
        setPendingMessage(null);
        setToast("The lobby has been closed.");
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
            mode === "joinLobby" ? lobbyCodeInput.join("").trim() : "";
        if (mode === "joinLobby" && !/^[A-Za-z0-9]{6}$/.test(lobbyCode)) {
            setToast("Enter a six-character lobby code.");
            return;
        }

        let createdLobbyCode: string | null = null;
        let newConnection: LobbyConnection | null = null;
        setPendingMessage(
            mode === "createLobby" ? "Creating lobby..." : "Joining lobby...",
        );

        try {
            const previousLobbyCode = getSavedLobbyCode();
            const previousPlayerId = getSavedPlayerId();
            if (previousLobbyCode && previousPlayerId) {
                try {
                    await api.leaveLobby(previousLobbyCode, previousPlayerId);
                } catch (error) {
                    if (!(error instanceof ApiError) || error.status !== 404) {
                        throw error;
                    }
                }
                clearLobbySession();
            }

            await api.createPlayer(playerid);
            savePlayerId(playerid);

            let targetLobbyCode = lobbyCode;
            if (mode === "createLobby") {
                const createdLobby = await api.createLobby(playerid);
                targetLobbyCode = createdLobby.lobbycode;
                createdLobbyCode = targetLobbyCode;
            }

            newConnection = await connectToLobby(targetLobbyCode, {
                onEvent: handleLobbyEvent,
                onError: (error) => setToast(error.message),
            });

            const joinedLobby = await api.joinLobby(targetLobbyCode, playerid);
            const session: LobbySession = {
                lobbyCode: targetLobbyCode,
                playerid,
                role: joinedLobby.role,
                snapshot: joinedLobby.snapshot,
                lastEvent: null,
                isClosed: joinedLobby.snapshot.state === "CLOSED",
            };

            connectionRef.current = newConnection;
            closingLobbyRef.current = null;
            countedRoundsRef.current.clear();
            scoresRef.current = { X: 0, O: 0 };
            setScores({ X: 0, O: 0 });
            saveLobbySession(targetLobbyCode, playerid);
            setActiveLobby(session);
            setFinalScores(null);
            setPlayerName(playerid);
            setScreen("lobby");

            if (joinedLobby.role === "SPECTATOR") {
                setToast("The lobby is full. You joined as a spectator.");
            }
        } catch (error) {
            await newConnection?.disconnect().catch(() => {});
            if (createdLobbyCode) {
                await api
                    .leaveLobby(createdLobbyCode, playerid)
                    .catch(() => {});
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
            try {
                await api.leaveLobby(
                    activeLobby.lobbyCode,
                    activeLobby.playerid,
                );
            } catch (error) {
                const lobbyAlreadyClosed =
                    error instanceof ApiError && error.status === 404;
                if (!activeLobby.isClosed && !lobbyAlreadyClosed) throw error;
            }
            await connectionRef.current?.disconnect();
            connectionRef.current = null;
            clearLobbySession();
            setActiveLobby(null);
            setScreen("menu");
            setFinalScores(scoresRef.current);
            setToast("You left the lobby.");
        } catch (error) {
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

    const submitEntry = (
        event: FormEvent<HTMLFormElement>,
        mode: EntryMode,
    ) => {
        event.preventDefault();
        void enterLobby(mode);
    };

    const showMenu = screen === "menu";
    const showEntry = screen === "createLobby" || screen === "joinLobby";
    const localPlayer = activeLobby?.snapshot.players.find(
        (player) => player.playerid === activeLobby.playerid,
    );
    const opponentPlayer = activeLobby?.snapshot.players.find(
        (player) =>
            player.role === "PLAYER" &&
            player.playerid !== activeLobby.playerid,
    );
    const currentTurnIsMine =
        localPlayer?.role === "PLAYER" &&
        localPlayer.symbol !== null &&
        activeLobby?.snapshot.turn === localPlayer.symbol;
    const winningLine = activeLobby
        ? getWinningLine(activeLobby.snapshot)
        : [];

    return (
        <main
            className={`ambient-background ${screen === "title" ? "ambient-grid-start" : "ambient-grid-menu"} relative flex min-h-dvh items-center justify-center overflow-x-hidden px-3 py-12 text-[1.6rem]`}
        >
            <ThemeSwitcher
                theme={theme}
                onToggle={() =>
                    setTheme((current) =>
                        current === "light" ? "dark" : "light",
                    )
                }
            />

            <section
                aria-label={
                    screen === "title" ? "Start Tic Tac Toe" : undefined
                }
                className={`screen-panel relative flex flex-col justify-between gap-8 rounded-lg bg-(--color-panel) ${screen === "title" ? "screen-panel-title items-center overflow-hidden" : screen === "history" ? "screen-panel-history p-6 sm:p-8" : "screen-panel-menu p-6 sm:p-8"}`}
                onClick={
                    screen === "title" ? () => setScreen("menu") : undefined
                }
                onKeyDown={
                    screen === "title"
                        ? (event) => {
                              if (event.key === " ") {
                                  event.preventDefault();
                                  setScreen("menu");
                              }
                          }
                        : undefined
                }
                role={screen === "title" ? "button" : undefined}
                tabIndex={screen === "title" ? 0 : undefined}
            >
                {screen === "title" ? (
                    <>
                        <div
                            className="title-marquee title-marquee-left"
                            aria-hidden="true"
                        >
                            {Array.from({ length: 4 }, (_, index) => (
                                <span key={index}>tic tac toe tic tac toe</span>
                            ))}
                        </div>
                        <div
                            className="title-marquee title-marquee-right"
                            aria-hidden="true"
                        >
                            {Array.from({ length: 4 }, (_, index) => (
                                <span key={index}>tic tac toe tic tac toe</span>
                            ))}
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-6 px-8 sm:px-16">
                            <div
                                className="title-logo w-full max-w-80"
                                role="img"
                                aria-label="Tic Tac Toe"
                            />
                            <p className="text-center text-[1.5rem]">
                                Tap or press Enter to start
                            </p>
                        </div>
                    </>
                ) : showMenu ? (
                    <>
                        <h1 className="text-center font-display text-4xl sm:text-5xl">
                            Main Menu
                        </h1>
                        <div className="flex flex-col">
                            <button
                                className="menu-button"
                                onClick={() => setScreen("createLobby")}
                                type="button"
                            >
                                Create Lobby
                            </button>
                            <button
                                className="menu-button"
                                onClick={() => setScreen("joinLobby")}
                                type="button"
                            >
                                Join Lobby
                            </button>
                            <button
                                className="menu-button"
                                onClick={() =>
                                    setScreen("history")
                                }
                                type="button"
                            >
                                History
                            </button>
                        </div>
                        <button
                            className="menu-button h-20 w-full"
                            onClick={() => setIsHelpOpen(true)}
                            type="button"
                        >
                            How to play
                        </button>
                        <p
                            aria-hidden="true"
                            className="pointer-events-none absolute bottom-2 right-3 font-display text-3xl text-(--color-grid)"
                        >
                            XOxO
                        </p>
                    </>
                ) : showEntry ? (
                    <>
                        <h1 className="text-center font-display text-4xl sm:text-5xl">
                            {screen === "createLobby"
                                ? "Create Lobby"
                                : "Join Lobby"}
                        </h1>
                        <form
                            autoComplete="off"
                            className="flex flex-col gap-6"
                            onSubmit={(event) =>
                                submitEntry(
                                    event,
                                    screen === "createLobby"
                                        ? "createLobby"
                                        : "joinLobby",
                                )
                            }
                        >
                            <label className="flex flex-col gap-2 text-[1.8rem]">
                                Player name
                                <input
                                    autoComplete="off"
                                    className="w-full rounded-lg border border-dashed border-(--color-text) bg-transparent px-4 py-3 font-sans text-[1.8rem]"
                                    maxLength={64}
                                    onChange={(event) =>
                                        setPlayerName(event.target.value)
                                    }
                                    required
                                    value={playerName}
                                />
                            </label>
                            {screen === "joinLobby" && (
                                <div className="mt-12 flex flex-col items-center gap-8 max-md:mt-[8vh] max-[480px]:mt-[6vh] max-[480px]:gap-6">
                                    <h2 className="text-center text-[2.4rem] max-[480px]:text-[2rem]">
                                        Enter lobby code
                                    </h2>
                                    <LobbyCodeInput
                                        onChange={setLobbyCodeInput}
                                        value={lobbyCodeInput}
                                    />
                                </div>
                            )}
                            <button
                                className="menu-button h-16 w-full"
                                type="submit"
                            >
                                {screen === "createLobby"
                                    ? "Create Lobby"
                                    : "Join Lobby"}
                            </button>
                        </form>
                        <button
                            className="menu-button h-16 w-full"
                            onClick={() => setScreen("menu")}
                            type="button"
                        >
                            Return to Main Menu
                        </button>
                    </>
                ) : screen === "history" ? (
                    <HistoryPage
                        api={api}
                        onClose={() => setScreen("menu")}
                    />
                ) : activeLobby ? (
                    <>
                        <h1 className="text-center font-display text-4xl sm:text-5xl">
                            {activeLobby.isClosed ||
                            activeLobby.snapshot.state === "CLOSED"
                                ? "Lobby Closed"
                                : "Lobby"}
                        </h1>
                        <ClickableLobbyCode
                            code={activeLobby.lobbyCode}
                            onCopied={() =>
                                setToast("Lobby code copied to clipboard.")
                            }
                            onCopyError={() =>
                                setToast("Could not copy the lobby code.")
                            }
                        />
                        <div className="flex flex-col items-center gap-3 text-center">
                            <p>
                                You joined as{" "}
                                {activeLobby.role === "SPECTATOR"
                                    ? "a spectator"
                                    : (localPlayer?.symbol ?? "a player")}
                                .
                            </p>
                            <p aria-live="polite">
                                {activeLobby.isClosed ||
                                activeLobby.snapshot.state === "CLOSED"
                                    ? "The lobby has ended."
                                    : activeLobby.snapshot.state === "PLAYING"
                                      ? currentTurnIsMine
                                          ? "Your turn."
                                          : activeLobby.snapshot.turn
                                            ? `${activeLobby.snapshot.turn}'s turn.`
                                            : "Round complete."
                                      : activeLobby.snapshot.state ===
                                          "ROUND_ENDED"
                                        ? activeLobby.snapshot.draw
                                            ? "The round is a draw."
                                            : `${activeLobby.snapshot.winner} wins this round.`
                                        : localPlayer?.ready
                                          ? "You are ready. Waiting for the other player."
                                          : opponentPlayer?.ready
                                            ? activeLobby.role === "PLAYER"
                                                ? `${opponentPlayer.playerid} is ready. Ready when you are.`
                                                : `${opponentPlayer.playerid} is ready. Waiting for the other player.`
                                          : activeLobby.snapshot.players.filter(
                                                (player) =>
                                                    player.role === "PLAYER",
                                            ).length < 2
                                            ? (activeLobby.lastEvent ??
                                              "Waiting for the other player.")
                                            : activeLobby.role === "PLAYER"
                                              ? "Both players are here. Ready when you are."
                                              : "Both players are here. Waiting for them to ready up."}
                            </p>
                        </div>
                        {activeLobby.snapshot.state !== "CLOSED" && (
                            <>
                                {activeLobby.snapshot.board && (
                                    <>
                                        <Scoreboard
                                            scores={scores}
                                            yourSymbol={
                                                localPlayer?.symbol ?? null
                                            }
                                        />
                                        <GameBoard
                                            board={activeLobby.snapshot.board}
                                            disabled={
                                                activeLobby.role !== "PLAYER" ||
                                                activeLobby.snapshot.roundstate !==
                                                    "ACTIVE" ||
                                                !currentTurnIsMine ||
                                                isMovePending ||
                                                Boolean(pendingMessage)
                                            }
                                            onMove={submitMove}
                                            yourSymbol={localPlayer?.symbol ?? null}
                                            winningLine={winningLine}
                                        />
                                    </>
                                )}
                                {activeLobby.role === "PLAYER" &&
                                    (activeLobby.snapshot.state === "WAITING" ||
                                        activeLobby.snapshot.state === "READY") &&
                                    !localPlayer?.ready && (
                                        <button
                                            className="menu-button h-16 w-full"
                                            disabled={Boolean(pendingMessage)}
                                            onClick={readyToPlay}
                                            type="button"
                                        >
                                            Ready to Play
                                        </button>
                                    )}
                                {activeLobby.role === "PLAYER" &&
                                    activeLobby.snapshot.state ===
                                        "ROUND_ENDED" && (
                                        <div className="flex w-full flex-col gap-2">
                                            {(opponentPlayer?.playagainvote ||
                                                localPlayer?.playagainvote) && (
                                                <p
                                                    aria-live="polite"
                                                    className="text-center text-[1.4rem]"
                                                >
                                                    {opponentPlayer?.playagainvote
                                                        ? `${opponentPlayer.playerid} voted to play again.`
                                                        : `Your rematch vote is sent. Waiting for ${opponentPlayer?.playerid ?? "the other player"}.`}
                                                </p>
                                            )}
                                            <div className="flex w-full flex-col gap-3 sm:flex-row">
                                                <button
                                                    className="menu-button h-16 w-full"
                                                    disabled={
                                                        Boolean(pendingMessage) ||
                                                        Boolean(
                                                            localPlayer?.playagainvote,
                                                        )
                                                    }
                                                    onClick={votePlayAgain}
                                                    type="button"
                                                >
                                                    {localPlayer?.playagainvote
                                                        ? "Rematch vote sent"
                                                        : opponentPlayer?.playagainvote
                                                          ? "Accept Rematch"
                                                          : "Play Again"}
                                                </button>
                                                <button
                                                    className="menu-button h-16 w-full"
                                                    disabled={
                                                        Boolean(pendingMessage) ||
                                                        Boolean(
                                                            localPlayer?.endgamevote,
                                                        )
                                                    }
                                                    onClick={voteEndLobby}
                                                    type="button"
                                                >
                                                    {localPlayer?.endgamevote
                                                        ? "End vote sent"
                                                        : "End Lobby"}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                            </>
                        )}
                        <button
                            className="menu-button leave-lobby-button h-16 w-full"
                            disabled={Boolean(pendingMessage)}
                            onClick={() => void leaveLobby()}
                            type="button"
                        >
                            Leave Lobby
                        </button>
                    </>
                ) : null}
            </section>

            {isHelpOpen && (
                <Modal
                    title="How to Play"
                    onClose={() => setIsHelpOpen(false)}
                />
            )}
            {finalScores && (
                <FinalScoreModal
                    onClose={() => setFinalScores(null)}
                    scores={finalScores}
                />
            )}
            {toast && (
                <Toast
                    key={toast}
                    message={toast}
                    onClose={() => setToast(null)}
                />
            )}
            {pendingMessage && <Spinner message={pendingMessage} />}
        </main>
    );
}

export default App;
