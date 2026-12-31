import { useCallback, useEffect, useState } from "react";
import { FinalScoreModal } from "./components/FinalScoreModal";
import { LeaveLobbyModal } from "./components/LeaveLobbyModal";
import { Modal } from "./components/Modal";
import { Spinner } from "./components/Spinner";
import { ThemeSwitcher } from "./components/ThemeSwitcher";
import { Toast } from "./components/Toast";
import { HistoryPage } from "./features/history/HistoryPage";
import { LobbyEntryForm } from "./features/entry/LobbyEntryForm";
import { MainMenu } from "./features/entry/MainMenu";
import { TitleScreen } from "./features/entry/TitleScreen";
import { LobbyFeature } from "./features/lobby/LobbyFeature";
import { useLobbyController } from "./features/lobby/useLobbyController";
import { useApi } from "./services/api";
import type { Screen, Theme } from "./types/Screen";
import { getSavedTheme } from "./util/themeUtil";
import { getSavedPlayerId } from "./util/sessionStorage";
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
    const [isHelpOpen, setIsHelpOpen] = useState(false);
    const [isLeaveLobbyModalOpen, setIsLeaveLobbyModalOpen] = useState(false);
    const [toast, setToast] = useState<string | null>(null);
    const lobby = useLobbyController({
        api,
        playerName,
        lobbyCodeInput,
        setPlayerName,
        setScreen,
        setToast,
        onDisconnected: () => setIsLeaveLobbyModalOpen(false),
    });
    const {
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
    } = lobby;

    const cancelLeaveLobbyModal = useCallback(() => {
        setIsLeaveLobbyModalOpen(false);
    }, []);

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        localStorage.setItem("data-theme", theme);
    }, [theme]);

    useEffect(() => {
        const handleKeyboard = (event: KeyboardEvent) => {
            if (isHelpOpen || finalScores || pendingMessage) {
                return;
            }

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
