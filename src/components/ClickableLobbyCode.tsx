type ClickableLobbyCodeProps = {
    code: string;
    onCopied: () => void;
    onCopyError: () => void;
};

async function copyText(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        const input = document.createElement("textarea");
        input.value = text;
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.append(input);
        input.select();
        const copied = document.execCommand("copy");
        input.remove();
        return copied;
    }
}

export function ClickableLobbyCode({
    code,
    onCopied,
    onCopyError,
}: ClickableLobbyCodeProps) {
    const handleCopy = async () => {
        if (await copyText(code)) {
            onCopied();
        }
        else onCopyError();
    };

    return (
        <div className="flex w-full flex-col items-center gap-5">
            <h2 className="text-center text-[2.4rem]">Lobby Code</h2>
            <button
                aria-label={`Copy lobby code ${code}`}
                className="lobby-code-display w-3/4 rounded-lg border border-solid border-(--color-grid) bg-(--color-panel) px-4 py-6 text-center font-bold text-[2.6rem] transition-[font-size] hover:text-[2.8rem] max-[480px]:w-[90%] max-[480px]:text-[2.2rem] max-[480px]:hover:text-[2.4rem]"
                onClick={() => void handleCopy()}
                type="button"
            >
                {code}
            </button>
        </div>
    );
}
