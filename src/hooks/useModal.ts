import { useCallback, useEffect, useRef, useState } from "react";

export function useModal(onClose: () => void) {
    const focusRef = useRef<HTMLButtonElement>(null);
    const closeTimeoutRef = useRef<number | null>(null);
    const isClosingRef = useRef(false);
    const [isClosing, setIsClosing] = useState(false);

    const close = useCallback(() => {
        if (isClosingRef.current) {
            return;
        }

        isClosingRef.current = true;
        setIsClosing(true);
        closeTimeoutRef.current = window.setTimeout(onClose, 250);
    }, [onClose]);

    useEffect(() => {
        focusRef.current?.focus();
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                close();
            }
        };
        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener("keydown", handleEscape);
            if (closeTimeoutRef.current !== null) {
                window.clearTimeout(closeTimeoutRef.current);
            }
        };
    }, [close]);

    return { close, focusRef, isClosing };
}
