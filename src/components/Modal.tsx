import { useCallback, useEffect, useRef, useState } from "react";

type ModalProps = {
    title: string;
    onClose: () => void;
};

const instructions = [
    [
        "Salitan ha.",
        "Place your symbol (X or O) on an empty square of the 3×3 board. Players take turns.",
    ],
    [
        "Puro lapag ka kase.",
        "Try to complete your own row of three while keeping an eye on your opponent.",
    ],
    [
        "Paldo!",
        "Be the first to get three matching symbols in a horizontal, vertical, or diagonal line.",
    ],
    [
        "Wala. kulit kayo ah.",
        "If all nine squares are filled and neither player has three in a row, the game ends in a draw.",
    ],
];

export function Modal({ title, onClose }: ModalProps) {
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const closeTimeoutRef = useRef<number | null>(null);
    const isClosingRef = useRef(false);
    const [isClosing, setIsClosing] = useState(false);

    const closeModal = useCallback(() => {
        if (isClosingRef.current) return;

        isClosingRef.current = true;
        setIsClosing(true);
        closeTimeoutRef.current = window.setTimeout(onClose, 250);
    }, [onClose]);

    useEffect(() => {
        closeButtonRef.current?.focus();

        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") closeModal();
        };
        window.addEventListener("keydown", closeOnEscape);

        return () => {
            window.removeEventListener("keydown", closeOnEscape);
            if (closeTimeoutRef.current !== null) {
                window.clearTimeout(closeTimeoutRef.current);
            }
        };
    }, [closeModal]);

    return (
        <div
            className={`fixed inset-0 z-30 grid place-items-center bg-black/10 p-3 backdrop-blur-[1px] ${isClosing ? "modal-backdrop-exit" : "modal-backdrop-enter"}`}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    closeModal();
                }
            }}
        >
            <section
                aria-labelledby="help-title"
                aria-modal="true"
                className={`${isClosing ? "help-modal-exit" : "help-modal-enter"} relative flex max-h-[90vh] w-[50vw] min-w-120 max-w-200 flex-col gap-8 overflow-y-auto rounded-lg border border-solid border-(--color-grid) bg-(--color-panel) p-10 max-md:w-[92vw] max-md:min-w-0 max-md:px-8 max-[480px]:max-h-[94vh] max-[480px]:w-[94vw] max-[480px]:gap-[1.2rem] max-[480px]:px-[1.2rem] max-[480px]:py-[1.6rem]`}
                role="dialog"
            >
                <button
                    aria-label="Close help"
                    className="absolute right-3 top-2 rounded px-2 py-1 font-display text-3xl hover:opacity-60 focus-visible:outline-2"
                    disabled={isClosing}
                    onClick={closeModal}
                    ref={closeButtonRef}
                    type="button"
                >
                    ×
                </button>
                <h2
                    className="pr-8 text-[3rem] max-[480px]:text-[2.2rem]"
                    id="help-title"
                >
                    {title}
                </h2>
                <p className="text-[1.7rem] leading-[1.45] max-[480px]:text-[1.5rem] max-[480px]:leading-[1.35]">
                    Welcome to Tic Tac Toe! Be the first player to get three of
                    your symbols in a row.
                </p>
                <ul className="flex list-none flex-col gap-6 p-0 max-[480px]:gap-4">
                    {instructions.map(([heading, description]) => (
                        <li key={heading}>
                            <h3 className="mb-2 text-[2.1rem] leading-[1.2] max-[480px]:text-[1.8rem]">
                                {heading}
                            </h3>
                            <p className="text-[1.7rem] leading-[1.45] max-[480px]:text-[1.5rem] max-[480px]:leading-[1.35]">
                                {description}
                            </p>
                        </li>
                    ))}
                </ul>
                <p className="text-[1.7rem] leading-[1.45] max-[480px]:text-[1.5rem] max-[480px]:leading-[1.35]">
                    Ready to play? GLHF!
                </p>
                <button
                    className="w-full rounded-lg border border-dashed border-(--color-text) px-4 py-3 transition-colors hover:border-(--color-text) focus-visible:border-(--color-move-win) focus-visible:outline-none"
                    disabled={isClosing}
                    onClick={closeModal}
                    type="button"
                >
                    Got it!
                </button>
            </section>
        </div>
    );
}
