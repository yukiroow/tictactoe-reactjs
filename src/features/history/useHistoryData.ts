import { useEffect, useState } from "react";
import type { ApiService } from "../../services/api";
import type { Move } from "../../types/Game";

export type HistoryTab = "lobbies" | "players";

type HistoryResult = {
    key: string;
    status: "loading" | "loaded" | "error";
    items: string[];
    moves: Move[];
    total: number;
    error: string | null;
};

type UseHistoryDataOptions = {
    api: ApiService;
    activeTab: HistoryTab;
    selectedPlayer: string | null;
    selectedLobby: string | null;
    selectedRound: string | null;
    page: number;
    setPage: (page: number) => void;
};

const PAGE_SIZE = 10;

export function useHistoryData({
    api,
    activeTab,
    selectedPlayer,
    selectedLobby,
    selectedRound,
    page,
    setPage,
}: UseHistoryDataOptions) {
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
                    if (!isCurrentRequest) {
                        return;
                    }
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

                if (!isCurrentRequest) {
                    return;
                }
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
                if (!isCurrentRequest) {
                    return;
                }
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
        selectedLobby,
        selectedPlayer,
        selectedRound,
        setPage,
    ]);

    return {
        isLoading: result.key !== requestKey || result.status === "loading",
        error: result.key === requestKey ? result.error : null,
        items: result.key === requestKey ? result.items : [],
        moves: result.key === requestKey ? result.moves : [],
        total: result.key === requestKey ? result.total : 0,
        retry: () => setRetryCount((count) => count + 1),
    };
}
