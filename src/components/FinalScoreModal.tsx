import { useCallback, useEffect, useRef, useState } from "react";

type FinalScoreModalProps = {
    scores: { X: number; O: number };
    onClose: () => void;
};

export function FinalScoreModal({ scores, onClose }: FinalScoreModalProps) {
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const closeTimeoutRef = useRef<number | null>(null);
    const isClosingRef = useRef(false);
    const [isClosing, setIsClosing] = useState(false);
    const winner = scores.X > scores.O ? "X" : scores.O > scores.X ? "O" : null;

    const closeModal = useCallback(() => {
        if (isClosingRef.current) return;
        isClosingRef.current = true;
        setIsClosing(true);
        closeTimeoutRef.current = window.setTimeout(onClose, 250);
    }, [onClose]);

    useEffect(() => {
        closeButtonRef.current?.focus();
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

    return (
        <div
            className={`fixed inset-0 z-30 grid place-items-center bg-black/10 p-3 backdrop-blur-[1px] ${isClosing ? "modal-backdrop-exit" : "modal-backdrop-enter"}`}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) closeModal();
            }}
        >
            <section
                aria-labelledby="final-score-title"
                aria-describedby="final-score-result"
                aria-modal="true"
                className={`${isClosing ? "help-modal-exit" : "help-modal-enter"} flex max-h-[90dvh] w-[min(50rem,94vw)] flex-col items-center gap-6 overflow-y-auto rounded-lg border border-solid border-(--color-grid) bg-(--color-panel) p-8 text-center sm:p-10`}
                role="dialog"
            >
                <h2
                    className="font-display text-5xl uppercase tracking-[0.08em] max-[480px]:text-4xl"
                    id="final-score-title"
                >
                    Final Score
                </h2>
                <p
                    className="text-[2.2rem] italic max-[480px]:text-[1.8rem]"
                    id="final-score-result"
                >
                    {winner ? `${winner} wins!` : "It's a draw!"}
                </p>
                <div className="flex w-full items-center justify-between border-y border-dashed border-(--color-grid) px-4 py-6">
                    <div
                        className={`flex min-w-0 flex-1 flex-col items-center gap-2 ${winner === "X" ? "text-(--color-move-win)" : ""}`}
                    >
                        <span className="font-display text-7xl leading-none max-[480px]:text-6xl">
                            {scores.X}
                        </span>
                        <span className="font-display text-5xl max-[480px]:text-4xl">
                            X
                        </span>
                    </div>
                    <span className="font-display text-6xl leading-none text-(--color-grid)">
                        :
                    </span>
                    <div
                        className={`flex min-w-0 flex-1 flex-col items-center gap-2 ${winner === "O" ? "text-(--color-move-win)" : ""}`}
                    >
                        <span className="font-display text-7xl leading-none max-[480px]:text-6xl">
                            {scores.O}
                        </span>
                        <span className="font-display text-5xl max-[480px]:text-4xl">
                            O
                        </span>
                    </div>
                </div>
                <button
                    className="menu-button h-16 w-full max-w-56"
                    disabled={isClosing}
                    onClick={closeModal}
                    ref={closeButtonRef}
                    type="button"
                >
                    OK
                </button>
            </section>
        </div>
    );
}
