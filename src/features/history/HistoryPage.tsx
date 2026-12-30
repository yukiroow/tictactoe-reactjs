import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type KeyboardEvent,
} from "react";
import type { ApiService } from "../../services/api";
import type { Move } from "../../types/Game";
import { ReplayBoard } from "../../components/ReplayBoard";
import "../../styles/history.css";

type HistoryPageProps = {
    api: ApiService;
    onClose: () => void;
};

type HistoryTab = "lobbies" | "players";
type HistoryResult = {
    key: string;
    status: "loading" | "loaded" | "error";
    items: string[];
    moves: Move[];
    total: number;
    error: string | null;
};

const PAGE_SIZE = 10;

export function HistoryPage({ api, onClose }: HistoryPageProps) {
    const [activeTab, setActiveTab] = useState<HistoryTab>("lobbies");
    const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);
    const [selectedLobby, setSelectedLobby] = useState<string | null>(null);
    const [selectedRound, setSelectedRound] = useState<string | null>(null);
    const [activeMoveIndex, setActiveMoveIndex] = useState<number | null>(null);
    const [page, setPage] = useState(1);
    const [retryCount, setRetryCount] = useState(0);
    const requestKey = [
        activeTab,
        selectedPlayer ?? "",
        selectedLobby ?? "",
        selectedRound ?? "",
        page,
        retryCount,
    ].join(":");
    const [result, setResult] = useState<HistoryResult>({
        key: "",
        status: "loading",
        items: [],
        moves: [],
        total: 0,
        error: null,
    });
    const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
    const isLoading = result.key !== requestKey || result.status === "loading";
    const error = result.key === requestKey ? result.error : null;
    const items = result.key === requestKey ? result.items : [];
    const moves = result.key === requestKey ? result.moves : [];
    const total = result.key === requestKey ? result.total : 0;
    const moveRowsRef = useRef<Array<HTMLTableRowElement | null>>([]);

    const handleMoveChange = useCallback((index: number | null) => {
        setActiveMoveIndex(index);
    }, []);

    useEffect(() => {
        if (activeMoveIndex !== null) {
            moveRowsRef.current[activeMoveIndex]?.scrollIntoView({
                block: "nearest",
            });
        }
    }, [activeMoveIndex]);

    useEffect(() => {
        let isCurrentRequest = true;

        const loadHistory = async () => {
            try {
                if (selectedRound) {
                    const response = await api.getRoundMoves(
                        selectedRound,
                        1,
                        PAGE_SIZE,
                    );
                    if (!isCurrentRequest) return;
                    setResult({
                        key: requestKey,
                        status: "loaded",
                        items: [],
                        moves: response.list,
                        total: response.total,
                        error: null,
                    });
                    return;
                }

                const response = selectedLobby
                    ? await api.getLobbyRounds(selectedLobby, page, PAGE_SIZE)
                    : selectedPlayer
                      ? await api.getPlayerLobbies(
                            selectedPlayer,
                            page,
                            PAGE_SIZE,
                        )
                      : activeTab === "players"
                        ? await api.getPlayers(page, PAGE_SIZE)
                        : await api.getLobbies(page, PAGE_SIZE);

                if (!isCurrentRequest) return;
                const lastPage = Math.max(
                    1,
                    Math.ceil(response.total / PAGE_SIZE),
                );
                if (page > lastPage) {
                    setPage(lastPage);
                    return;
                }
                setResult({
                    key: requestKey,
                    status: "loaded",
                    items: response.list,
                    moves: [],
                    total: response.total,
                    error: null,
                });
            } catch (requestError) {
                if (!isCurrentRequest) return;
                setResult({
                    key: requestKey,
                    status: "error",
                    items: [],
                    moves: [],
                    total: 0,
                    error:
                        requestError instanceof Error
                            ? requestError.message
                            : "Could not load history. Please try again.",
                });
            }
        };

        void loadHistory();
        return () => {
            isCurrentRequest = false;
        };
    }, [
        activeTab,
        api,
        page,
        requestKey,
        retryCount,
        selectedLobby,
        selectedPlayer,
        selectedRound,
    ]);

    const selectTab = (tab: HistoryTab) => {
        setActiveTab(tab);
        setSelectedPlayer(null);
        setSelectedLobby(null);
        setSelectedRound(null);
        setPage(1);
    };

    const handleTabKeyDown = (
        event: KeyboardEvent<HTMLButtonElement>,
        currentTab: HistoryTab,
    ) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

        event.preventDefault();
        const nextTab = currentTab === "lobbies" ? "players" : "lobbies";
        selectTab(nextTab);
        tabRefs.current[nextTab === "lobbies" ? 0 : 1]?.focus();
    };

    const selectItem = (item: string) => {
        if (selectedLobby) {
            setSelectedRound(item);
            setActiveMoveIndex(null);
        } else if (selectedPlayer) {
            setSelectedLobby(item);
        } else if (activeTab === "players") {
            setSelectedPlayer(item);
        } else {
            setSelectedLobby(item);
        }
        setPage(1);
    };

    const goBack = () => {
        if (selectedRound) {
            setSelectedRound(null);
            setActiveMoveIndex(null);
        } else if (selectedLobby) {
            setSelectedLobby(null);
        } else if (selectedPlayer) {
            setSelectedPlayer(null);
        } else {
            onClose();
            return;
        }
        setPage(1);
    };

    const heading = selectedRound
        ? "Move History"
        : selectedLobby
          ? "Rounds"
          : selectedPlayer
            ? "Player Lobbies"
            : activeTab === "players"
              ? "Players"
              : "Lobbies";
    const emptyMessage = selectedLobby
        ? "No recorded rounds in this lobby."
        : selectedPlayer
          ? "This player has no recorded lobbies."
          : activeTab === "players"
            ? "No players with recorded games yet."
            : "No recorded lobbies yet.";
    const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-4">
            <h1 className="text-center font-display text-4xl sm:text-5xl">
                History
            </h1>
            <div
                aria-label="History sections"
                className="flex gap-3"
                role="tablist"
            >
                <button
                    aria-controls="history-tab-panel"
                    aria-selected={activeTab === "lobbies"}
                    className={`flex-1 rounded-lg border border-dashed px-3 py-2 ${activeTab === "lobbies" ? "border-(--color-text) bg-(--color-bg)" : "border-transparent"}`}
                    onClick={() => selectTab("lobbies")}
                    onKeyDown={(event) => handleTabKeyDown(event, "lobbies")}
                    ref={(element) => {
                        tabRefs.current[0] = element;
                    }}
                    role="tab"
                    tabIndex={activeTab === "lobbies" ? 0 : -1}
                    type="button"
                    id="history-lobbies-tab"
                >
                    All Lobbies
                </button>
                <button
                    aria-controls="history-tab-panel"
                    aria-selected={activeTab === "players"}
                    className={`flex-1 rounded-lg border border-dashed px-3 py-2 ${activeTab === "players" ? "border-(--color-text) bg-(--color-bg)" : "border-transparent"}`}
                    onClick={() => selectTab("players")}
                    onKeyDown={(event) => handleTabKeyDown(event, "players")}
                    ref={(element) => {
                        tabRefs.current[1] = element;
                    }}
                    role="tab"
                    tabIndex={activeTab === "players" ? 0 : -1}
                    type="button"
                    id="history-players-tab"
                >
                    Per Player
                </button>
            </div>
            <section
                aria-label={heading}
                aria-live="polite"
                aria-labelledby={
                    activeTab === "lobbies"
                        ? "history-lobbies-tab"
                        : "history-players-tab"
                }
                className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto"
                id="history-tab-panel"
                role="tabpanel"
            >
                <h2 className="break-all text-center text-[2rem]">
                    {selectedRound ??
                        selectedLobby ??
                        selectedPlayer ??
                        heading}
                </h2>
                {isLoading ? (
                    <p className="text-center">
                        Loading {heading.toLowerCase()}...
                    </p>
                ) : error ? (
                    <div className="flex flex-col items-center gap-4 text-center">
                        <p role="alert">{error}</p>
                        <button
                            className="menu-button h-16 w-full"
                            onClick={() => setRetryCount((count) => count + 1)}
                            type="button"
                        >
                            Retry
                        </button>
                    </div>
                ) : selectedRound ? (
                    moves.length ? (
                        <>
                            <ReplayBoard
                                moves={moves}
                                onMoveChange={handleMoveChange}
                            />
                            <div className="history-move-list">
                                <table className="w-full border-collapse text-left text-[1.4rem]">
                                    <thead className="sticky top-0 bg-(--color-panel)">
                                        <tr>
                                            <th className="border-b border-dashed border-(--color-grid) p-2">
                                                Player
                                            </th>
                                            <th className="border-b border-dashed border-(--color-grid) p-2">
                                                Mark
                                            </th>
                                            <th className="border-b border-dashed border-(--color-grid) p-2">
                                                Cell
                                            </th>
                                            <th className="border-b border-dashed border-(--color-grid) p-2">
                                                Date saved
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {moves.map((move, index) => (
                                            <tr
                                                aria-current={
                                                    activeMoveIndex === index
                                                        ? "step"
                                                        : undefined
                                                }
                                                key={`${move.datesave}-${index}`}
                                                ref={(row) => {
                                                    moveRowsRef.current[index] =
                                                        row;
                                                }}
                                            >
                                                <td className="break-all border-b border-dashed border-(--color-grid) p-2">
                                                    {move.playerid}
                                                </td>
                                                <td className="border-b border-dashed border-(--color-grid) p-2">
                                                    {move.symbol}
                                                </td>
                                                <td className="border-b border-dashed border-(--color-grid) p-2">
                                                    {move.location}
                                                </td>
                                                <td className="border-b border-dashed border-(--color-grid) p-2">
                                                    {move.datesave}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    ) : (
                        <p className="text-center">
                            No moves were recorded for this round.
                        </p>
                    )
                ) : items.length ? (
                    <ol className="m-0 flex list-none flex-col p-0">
                        {items.map((item, index) => (
                            <li key={item}>
                                <button
                                    className="w-full border-b border-dashed border-(--color-grid) px-3 py-3 text-left hover:bg-(--color-bg) focus-visible:border-(--color-move-win) focus-visible:outline-none"
                                    onClick={() => selectItem(item)}
                                    type="button"
                                >
                                    <span className="mr-4 inline-block w-8 text-right text-(--color-grid)">
                                        {(page - 1) * PAGE_SIZE + index + 1}.
                                    </span>
                                    <span className="break-all">{item}</span>
                                </button>
                            </li>
                        ))}
                    </ol>
                ) : (
                    <p className="text-center">{emptyMessage}</p>
                )}
            </section>
            {!selectedRound && !isLoading && !error && total > PAGE_SIZE && (
                <nav
                    aria-label={`${heading} pages`}
                    className="flex items-center justify-between gap-3"
                >
                    <button
                        className="rounded-lg border border-dashed border-(--color-text) px-4 py-2 disabled:opacity-50"
                        disabled={page <= 1}
                        onClick={() => setPage((current) => current - 1)}
                        type="button"
                    >
                        Previous
                    </button>
                    <span>
                        Page {page} of {lastPage}
                    </span>
                    <button
                        className="rounded-lg border border-dashed border-(--color-text) px-4 py-2 disabled:opacity-50"
                        disabled={page >= lastPage}
                        onClick={() => setPage((current) => current + 1)}
                        type="button"
                    >
                        Next
                    </button>
                </nav>
            )}
            <div className="flex gap-3">
                {(selectedPlayer || selectedLobby || selectedRound) && (
                    <button
                        className="menu-button h-16 flex-1"
                        onClick={goBack}
                        type="button"
                    >
                        Back
                    </button>
                )}
                <button
                    className="menu-button h-16 flex-1"
                    onClick={onClose}
                    type="button"
                >
                    Return to Main Menu
                </button>
            </div>
        </div>
    );
}
