import { useEffect, useState } from "react";
import { Modal } from "./components/Modal";
import { ThemeSwitcher } from "./components/ThemeSwitcher";
import { Toast } from "./components/Toast";
import type { Theme, Screen } from "./types/Screen";
import { getSavedTheme } from "./util/themeUtil";
import "./styles/background.css";
import "./styles/title.css";

function App() {
    const [screen, setScreen] = useState<Screen>("title");
    const [theme, setTheme] = useState<Theme>(getSavedTheme);
    const [isHelpOpen, setIsHelpOpen] = useState(false);
    const [toast, setToast] = useState<string | null>(null);

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        localStorage.setItem("data-theme", theme);
    }, [theme]);

    useEffect(() => {
        const startFromKeyboard = (event: KeyboardEvent) => {
            if (isHelpOpen) return;

            if (screen === "title" && event.key === "Enter") {
                setScreen("menu");
            } else if (screen === "menu" && event.key === "Escape") {
                setScreen("title");
            }
        };

        window.addEventListener("keydown", startFromKeyboard);

        return () => {
            window.removeEventListener("keydown", startFromKeyboard);
        };
    }, [isHelpOpen, screen]);

    const showNextPhaseNotice = () => {
        setToast("Lobby and history screens are coming in the next phase.");
    };

    return (
        <main
            className={`ambient-background ${screen === "title" ? "ambient-grid-start" : "ambient-grid-menu"} relative flex min-h-dvh items-center justify-center overflow-hidden px-3 py-12 text-[1.6rem]`}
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
                className={`screen-panel relative flex flex-col justify-between gap-8 rounded-lg bg-(--color-panel) ${screen === "title" ? "screen-panel-title items-center overflow-hidden" : "screen-panel-menu p-6 sm:p-8"}`}
                onClick={
                    screen === "title" ? () => setScreen("menu") : undefined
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
                ) : (
                    <>
                        <h1 className="text-center font-display text-4xl sm:text-5xl">
                            Main Menu
                        </h1>
                        <div className="flex flex-col">
                            <button
                                className="h-20 rounded-lg border border-dashed border-transparent bg-transparent font-display text-3xl transition-colors hover:border-(--color-text) focus-visible:border-(--color-move-win) focus-visible:outline-none"
                                onClick={showNextPhaseNotice}
                            >
                                Create Lobby
                            </button>
                            <button
                                className="h-20 rounded-lg border border-dashed border-transparent bg-transparent font-display text-3xl transition-colors hover:border-(--color-text) focus-visible:border-(--color-move-win) focus-visible:outline-none"
                                onClick={showNextPhaseNotice}
                            >
                                Join Lobby
                            </button>
                            <button
                                className="h-20 rounded-lg border border-dashed border-transparent bg-transparent font-display text-3xl transition-colors hover:border-(--color-text) focus-visible:border-(--color-move-win) focus-visible:outline-none"
                                onClick={showNextPhaseNotice}
                            >
                                History
                            </button>
                        </div>
                        <button
                            className="h-20 w-full rounded-lg border border-dashed border-transparent bg-transparent text-center font-display text-3xl transition-colors hover:border-(--color-text) focus-visible:border-(--color-move-win) focus-visible:outline-none"
                            onClick={() => setIsHelpOpen(true)}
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
                )}
            </section>

            {isHelpOpen && (
                <Modal
                    title="How to Play"
                    onClose={() => setIsHelpOpen(false)}
                />
            )}
            {toast && (
                <Toast
                    key={toast}
                    message={toast}
                    onClose={() => setToast(null)}
                />
            )}
        </main>
    );
}

export default App;
