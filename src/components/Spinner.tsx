type SpinnerProps = {
    message: string;
};

export function Spinner({ message }: SpinnerProps) {
    return (
        <div
            className="fixed inset-0 z-40 grid place-items-center bg-black/10 p-4 backdrop-blur-[1px]"
            role="status"
            aria-label={message}
        >
            <div className="flex w-[min(92vw,36rem)] flex-col items-center gap-6 rounded-lg border border-dashed border-(--color-text) bg-(--color-panel) p-8">
                <span
                    aria-hidden="true"
                    className="spinner-ring size-12 rounded-full border-4 border-dashed border-(--color-grid) border-t-(--color-text)"
                />
                <p className="font-display text-3xl">{message}</p>
            </div>
        </div>
    );
}
