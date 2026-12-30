import { useRef } from "react";

type LobbyCodeInputProps = {
    value: string[];
    onChange: (value: string[]) => void;
};

export function LobbyCodeInput({ value, onChange }: LobbyCodeInputProps) {
    const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

    const replaceFrom = (start: number, rawValue: string) => {
        const characters = rawValue
            .replace(/[^a-z0-9]/gi, "")
            .toUpperCase()
            .slice(0, 6 - start);
        const nextValue = [...value];

        characters.split("").forEach((character, offset) => {
            nextValue[start + offset] = character;
        });

        onChange(nextValue);
        inputRefs.current[Math.min(start + characters.length, 5)]?.focus();
    };

    const clearCharacter = (index: number) => {
        const nextValue = [...value];
        nextValue[index] = "";
        onChange(nextValue);
    };

    return (
        <div className="flex w-full gap-[1.2rem] max-[480px]:gap-[0.8rem]">
            {Array.from({ length: 6 }, (_, index) => (
                <input
                    aria-label={`Lobby code character ${index + 1}`}
                    autoCapitalize="none"
                    autoComplete="off"
                    className="lobby-code-input h-28 min-w-0 flex-1 rounded-lg border border-solid border-(--color-grid) bg-(--color-panel) p-0 text-center text-[3rem] font-bold focus:border-(--color-text) focus:outline-none max-md:h-24 max-md:text-[2.6rem] max-[480px]:h-22 max-[480px]:text-[2.2rem]"
                    key={index}
                    maxLength={1}
                    onChange={(event) => replaceFrom(index, event.target.value)}
                    onFocus={(event) => event.currentTarget.select()}
                    onKeyDown={(event) => {
                        if (
                            event.key === "Backspace" &&
                            !value[index] &&
                            index > 0
                        ) {
                            event.preventDefault();
                            clearCharacter(index - 1);
                            inputRefs.current[index - 1]?.focus();
                        } else if (event.key === "ArrowLeft" && index > 0) {
                            event.preventDefault();
                            inputRefs.current[index - 1]?.focus();
                        } else if (event.key === "ArrowRight" && index < 5) {
                            event.preventDefault();
                            inputRefs.current[index + 1]?.focus();
                        }
                    }}
                    onPaste={(event) => {
                        event.preventDefault();
                        replaceFrom(index, event.clipboardData.getData("text"));
                    }}
                    ref={(element) => {
                        inputRefs.current[index] = element;
                    }}
                    spellCheck={false}
                    value={value[index] ?? ""}
                />
            ))}
        </div>
    );
}
