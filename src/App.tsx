import { useCallback, useEffect, useRef, useState } from "react";
import { FinalScoreModal } from "./components/FinalScoreModal";
import { LeaveLobbyModal } from "./components/LeaveLobbyModal";
import { Modal } from "./components/Modal";
import { Spinner } from "./components/Spinner";
import { ThemeSwitcher } from "./components/ThemeSwitcher";
import { Toast } from "./components/Toast";
import { HistoryPage } from "./features/history/HistoryPage";
import { addRoundWin } from "./features/game/gameUtils";
import type { EntryMode } from "./types/entryTypes";
import { LobbyEntryForm } from "./features/entry/LobbyEntryForm";
import { MainMenu } from "./features/entry/MainMenu";
import { TitleScreen } from "./features/entry/TitleScreen";
import { LobbyFeature } from "./features/lobby/LobbyFeature";
import {
    closeLobbySession as closeLobbySessionAction,
    enterLobbySession,
    leaveLobbySession,
} from "./features/lobby/lobbyActions";
import {
    getLobbyEventMessage,
    updateSnapshotFromEvent,
} from "./features/lobby/lobbyUtils";
import { useApi } from "./services/api";
import {
    LobbyConnectionError,
    type LobbyConnection,
} from "./services/lobbySocket";
import type { LobbyEvent, LobbySnapshot, MoveSymbol } from "./types/Game";
import type { LobbySession } from "./types/Session";
import type { Screen, Theme } from "./types/Screen";
import { getSavedTheme } from "./util/themeUtil";
import { clearLobbySession, getSavedPlayerId } from "./util/sessionStorage";
import { normalizeLobbyCode } from "./util/apiUtil";
import { normalizeUsername } from "./util/playerUtil";
import { ApiError, ServerUnavailableError } from "./hooks/useApiRequest";
import "./styles/background.css";
import "./styles/lobby.css";
import "./styles/title.css";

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
    const [isLeaveLobbyModalOpen, setIsLeaveLobbyModalOpen] = useState(false);
    const [toast, setToast] = useState<string | null>(null);
    const [pendingMessage, setPendingMessage] = useState<string | null>(null);
    const [isMovePending, setIsMovePending] = useState(false);
    const connectionRef = useRef<LobbyConnection | null>(null);
    const closingLobbyRef = useRef<string | null>(null);
    const countedRoundsRef = useRef(new Set<string>());
    const scoresRef = useRef({ X: 0, O: 0 });

    const returnToMenuAfterDisconnect = () => {
        void connectionRef.current?.disconnect().catch(() => {});
        connectionRef.current = null;
        closingLobbyRef.current = null;
        clearLobbySession();
        setActiveLobby(null);
        setScreen("menu");
        setIsLeaveLobbyModalOpen(false);
        setFinalScores(null);
        setPendingMessage(null);
        setIsMovePending(false);
        setToast("The server connection was lost. You were returned to the menu.");
    };

    const isServerUnavailable = (error: unknown): boolean =>
        error instanceof ServerUnavailableError ||
        error instanceof LobbyConnectionError ||
        (error instanceof ApiError && error.status >= 500);

    const cancelLeaveLobbyModal = useCallback(() => {
        setIsLeaveLobbyModalOpen(false);
    }, []);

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
        if (!activeLobby) return;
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
        if (!roundId) return;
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
        if (!activeLobby) return;
        void performSnapshotAction("Sending rematch vote...", () =>
            api.votePlayAgain(activeLobby.lobbyCode, activeLobby.playerid),
        );
    };

    const closeLobbySession = async (lobbyCode: string) => {
        if (closingLobbyRef.current === lobbyCode) return;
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
                    <TitleScreen />
                ) : showMenu ? (
                    <MainMenu
                        onCreateLobby={() => setScreen("createLobby")}
                        onHistory={() => setScreen("history")}
                        onHelp={() => setIsHelpOpen(true)}
                        onJoinLobby={() => setScreen("joinLobby")}
                    />
                ) : showEntry ? (
                    <LobbyEntryForm
                        lobbyCode={lobbyCodeInput}
                        mode={
                            screen === "createLobby"
                                ? "createLobby"
                                : "joinLobby"
                        }
                        onLobbyCodeChange={setLobbyCodeInput}
                        onPlayerNameChange={setPlayerName}
                        onReturn={() => setScreen("menu")}
                        onSubmit={enterLobby}
                        playerName={playerName}
                    />
                ) : screen === "history" ? (
                    <HistoryPage api={api} onClose={() => setScreen("menu")} />
                ) : activeLobby ? (
                    <LobbyFeature
                        isMovePending={isMovePending}
                        lobby={activeLobby}
                        onCopy={() =>
                            setToast("Lobby code copied to clipboard.")
                        }
                        onCopyError={() =>
                            setToast("Could not copy the lobby code.")
                        }
                        onLeave={() => setIsLeaveLobbyModalOpen(true)}
                        onMove={submitMove}
                        onPlayAgain={votePlayAgain}
                        onReady={readyToPlay}
                        opponentPlayerId={opponentPlayer?.playerid ?? null}
                        opponentReady={Boolean(opponentPlayer?.ready)}
                        opponentVotedToPlayAgain={Boolean(
                            opponentPlayer?.playagainvote,
                        )}
                        pendingMessage={pendingMessage}
                        playerVotedToPlayAgain={Boolean(
                            localPlayer?.playagainvote,
                        )}
                        scores={scores}
                    />
                ) : null}
            </section>

            {isHelpOpen && (
                <Modal
                    title="How to Play"
                    onClose={() => setIsHelpOpen(false)}
                />
            )}
            {isLeaveLobbyModalOpen && activeLobby && (
                <LeaveLobbyModal
                    onCancel={cancelLeaveLobbyModal}
                    onConfirm={() => void leaveLobby()}
                    role={activeLobby.role}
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
