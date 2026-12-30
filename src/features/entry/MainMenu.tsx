type MainMenuProps = {
    onCreateLobby: () => void;
    onJoinLobby: () => void;
    onHistory: () => void;
    onHelp: () => void;
};

export function MainMenu({
    onCreateLobby,
    onJoinLobby,
    onHistory,
    onHelp,
}: MainMenuProps) {
    return (
        <>
            <h1 className="text-center font-display text-4xl sm:text-5xl">
                Main Menu
            </h1>
            <div className="flex flex-col">
                <button
                    className="menu-button"
                    onClick={onCreateLobby}
                    type="button"
                >
                    Create Lobby
                </button>
                <button
                    className="menu-button"
                    onClick={onJoinLobby}
                    type="button"
                >
                    Join Lobby
                </button>
                <button
                    className="menu-button"
                    onClick={onHistory}
                    type="button"
                >
                    History
                </button>
            </div>
            <button
                className="menu-button h-20 w-full"
                onClick={onHelp}
                type="button"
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
    );
}
