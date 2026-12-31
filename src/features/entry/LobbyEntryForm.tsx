import type { SubmitEvent } from "react";
import { LobbyCodeInput } from "../../components/LobbyCodeInput";
import type { EntryMode } from "../../types/entryTypes";

type LobbyEntryFormProps = {
    mode: EntryMode;
    playerName: string;
    lobbyCode: string[];
    onPlayerNameChange: (name: string) => void;
    onLobbyCodeChange: (code: string[]) => void;
    onSubmit: (mode: EntryMode) => void;
    onReturn: () => void;
};

export function LobbyEntryForm({
    mode,
    playerName,
    lobbyCode,
    onPlayerNameChange,
    onLobbyCodeChange,
    onSubmit,
    onReturn,
}: LobbyEntryFormProps) {
    const isJoining = mode === "joinLobby";
    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        onSubmit(mode);
    };

    return (
        <>
            <h1 className="text-center font-display text-4xl sm:text-5xl">
                {isJoining ? "Join Lobby" : "Create Lobby"}
            </h1>
            <form
                autoComplete="off"
                className="flex flex-col gap-6"
                onSubmit={handleSubmit}
            >
                <label className="flex flex-col gap-2 text-[1.8rem]">
                    Player name
                    <input
                        autoComplete="off"
                        className="w-full rounded-lg border border-dashed border-(--color-text) bg-transparent px-4 py-3 font-sans text-[1.8rem]"
                        maxLength={64}
                        onChange={(event) =>
                            onPlayerNameChange(event.target.value)
                        }
                        required
                        value={playerName}
                    />
                </label>
                {isJoining && (
                    <div className="mt-12 flex flex-col items-center gap-8 max-md:mt-[8vh] max-[480px]:mt-[6vh] max-[480px]:gap-6">
                        <h2 className="text-center text-[2.4rem] max-[480px]:text-[2rem]">
                            Enter lobby code
                        </h2>
                        <LobbyCodeInput
                            onChange={onLobbyCodeChange}
                            value={lobbyCode}
                        />
                    </div>
                )}
                <button className="menu-button h-16 w-full" type="submit">
                    {isJoining ? "Join Lobby" : "Create Lobby"}
                </button>
            </form>
            <button
                className="menu-button h-16 w-full"
                onClick={onReturn}
                type="button"
            >
                Return to Main Menu
            </button>
        </>
    );
}
