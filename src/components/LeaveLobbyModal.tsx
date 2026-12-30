import { useCallback, useEffect, useRef, useState } from "react";

type LeaveLobbyModalProps = {
    role: "PLAYER" | "SPECTATOR";
    onCancel: () => void;
    onConfirm: () => void;
};

export function LeaveLobbyModal({
    role,
    onCancel,
    onConfirm,
}: LeaveLobbyModalProps) {
    const cancelButtonRef = useRef<HTMLButtonElement>(null);
    const closeTimeoutRef = useRef<number | null>(null);
    const isClosingRef = useRef(false);
    const [isClosing, setIsClosing] = useState(false);
    const message =
        role === "SPECTATOR"
            ? "You will need to re-enter the lobby code to spectate again."
            : "You will need to create a new lobby.";

    const closeModal = useCallback(() => {
        if (isClosingRef.current) return;

        isClosingRef.current = true;
        setIsClosing(true);
        closeTimeoutRef.current = window.setTimeout(onCancel, 250);
    }, [onCancel]);

    useEffect(() => {
        cancelButtonRef.current?.focus();
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") closeModal();
        };
        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener("keydown", handleEscape);
            if (closeTimeoutRef.current !== null) {
                window.clearTimeout(closeTimeoutRef.current);
            }
        };
    }, [closeModal]);

    const confirmLeave = () => {
        onConfirm();
        closeModal();
    };

    return (
        <div
            className={`fixed inset-0 z-40 grid place-items-center bg-black/10 p-3 backdrop-blur-[1px] ${isClosing ? "modal-backdrop-exit" : "modal-backdrop-enter"}`}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) closeModal();
            }}
        >
            <section
                aria-describedby="leave-lobby-description"
                aria-labelledby="leave-lobby-title"
                aria-modal="true"
                className={`${isClosing ? "help-modal-exit" : "help-modal-enter"} relative flex w-[min(30rem,94vw)] flex-col gap-8 rounded-lg border border-dashed border-(--color-text) bg-(--color-panel) p-8 max-[480px]:gap-6 max-[480px]:p-6`}
                role="dialog"
            >
                <button
                    aria-label="Close confirmation"
                    className="absolute right-3 top-2 rounded px-2 py-1 font-display text-3xl hover:opacity-60 focus-visible:outline-2"
                    disabled={isClosing}
                    onClick={closeModal}
                    type="button"
                >
                    ×
                </button>
                <h2
                    className="pr-8 font-display text-4xl"
                    id="leave-lobby-title"
                >
                    Leave Lobby
                </h2>
                <p
                    className="text-[1.7rem] leading-[1.45] max-[480px]:text-[1.5rem]"
                    id="leave-lobby-description"
                >
                    {message}
                </p>
                <div className="flex justify-end gap-4">
                    <button
                        className="min-w-28 rounded-lg px-4 py-3 text-[1.6rem] hover:opacity-80 focus-visible:outline-2 focus-visible:outline-(--color-move-win)"
                        disabled={isClosing}
                        onClick={closeModal}
                        ref={cancelButtonRef}
                        type="button"
                    >
                        No
                    </button>
                    <button
                        className="min-w-28 rounded-lg border border-dashed border-(--color-text) bg-(--color-panel) px-4 py-3 text-[1.6rem] hover:border-(--color-move-win) hover:text-(--color-move-win) focus-visible:border-(--color-move-win) focus-visible:outline-none"
                        disabled={isClosing}
                        onClick={confirmLeave}
                        type="button"
                    >
                        Yes
                    </button>
                </div>
            </section>
        </div>
    );
}
