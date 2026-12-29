import { useEffect, useState } from "react";

type ToastProps = {
    message: string;
    onClose: () => void;
};

export function Toast({ message, onClose }: ToastProps) {
    const [isExiting, setIsExiting] = useState(false);

    useEffect(() => {
        const exitTimeout = window.setTimeout(() => setIsExiting(true), 4650);
        const closeTimeout = window.setTimeout(onClose, 5000);

        return () => {
            window.clearTimeout(exitTimeout);
            window.clearTimeout(closeTimeout);
        };
    }, [message, onClose]);

    return (
        <div
            className={`fixed left-0 top-20 z-20 flex w-[min(94vw,40rem)] items-center gap-4 rounded-r-lg border border-l-0 border-dashed border-(--color-text) bg-(--color-panel) px-5 py-4 shadow-lg ${isExiting ? "toast-exit" : "toast-enter"}`}
            role="status"
        >
            <span aria-hidden="true" className="toast-icon h-8 w-6 shrink-0" />
            <p className="flex-1">{message}</p>
            <button
                aria-label="Dismiss notification"
                className="px-2 text-2xl hover:opacity-60"
                onClick={onClose}
                type="button"
            >
                ×
            </button>
        </div>
    );
}
