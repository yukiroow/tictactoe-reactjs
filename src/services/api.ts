import { useMemo } from "react";
import { useApiRequest } from "../hooks/useApiRequest";
import { lobbyPath } from "../util/apiUtil";
import type {
    ApiResponse,
    CreateLobbyResponse,
    JoinLobbyResponse,
    LeaveLobbyResponse,
} from "../types/DTO";
import type { LobbySnapshot, Move } from "../types/Game";

type ApiRequest = ReturnType<typeof useApiRequest>;

const DEFAULT_PAGE_SIZE = 10;

export type ApiService = {
    checkHealth: () => Promise<{ msg: string }>;
    createPlayer: (username: string) => Promise<void>;
    createLobby: (playerid: string) => Promise<CreateLobbyResponse>;
    joinLobby: (
        lobbyCode: string,
        playerid: string,
    ) => Promise<JoinLobbyResponse>;
    leaveLobby: (
        lobbyCode: string,
        playerid: string,
    ) => Promise<LeaveLobbyResponse>;
    readyLobby: (lobbyCode: string, playerid: string) => Promise<LobbySnapshot>;
    makeMove: (
        lobbyCode: string,
        playerid: string,
        roundid: string,
        location: number,
    ) => Promise<LobbySnapshot>;
    votePlayAgain: (
        lobbyCode: string,
        playerid: string,
    ) => Promise<LobbySnapshot>;
    voteEndLobby: (
        lobbyCode: string,
        playerid: string,
    ) => Promise<LobbySnapshot>;
    getPlayers: (
        page?: number,
        limit?: number,
    ) => Promise<ApiResponse<string[]>>;
    getPlayerLobbies: (
        username: string,
        page?: number,
        limit?: number,
    ) => Promise<ApiResponse<string[]>>;
    getLobbies: (
        page?: number,
        limit?: number,
    ) => Promise<ApiResponse<string[]>>;
    getLobbyRounds: (
        lobbyCode: string,
        page?: number,
        limit?: number,
    ) => Promise<ApiResponse<string[]>>;
    getRoundMoves: (
        roundId: string,
        page?: number,
        limit?: number,
    ) => Promise<ApiResponse<Move[]>>;
};

function createApiService(request: ApiRequest): ApiService {
    function postJson<T>(path: string, body: unknown): Promise<T> {
        return request<T>(path, {
            method: "POST",
            body: JSON.stringify(body),
        });
    }

    function getPage<T>(path: string, page = 1, limit = DEFAULT_PAGE_SIZE) {
        const params = new URLSearchParams({
            page: String(page),
            limit: String(limit),
        });
        return request<T>(`${path}?${params}`);
    }

    function checkHealth(): Promise<{ msg: string }> {
        return request("/health");
    }

    function createPlayer(username: string): Promise<void> {
        return postJson("/game/player", { username });
    }

    function createLobby(playerid: string): Promise<CreateLobbyResponse> {
        return postJson("/game/lobby", { playerid });
    }

    function joinLobby(
        lobbyCode: string,
        playerid: string,
    ): Promise<JoinLobbyResponse> {
        return postJson(`${lobbyPath(lobbyCode)}/join`, { playerid });
    }

    function leaveLobby(
        lobbyCode: string,
        playerid: string,
    ): Promise<LeaveLobbyResponse> {
        return postJson(`${lobbyPath(lobbyCode)}/leave`, { playerid });
    }

    function readyLobby(
        lobbyCode: string,
        playerid: string,
    ): Promise<LobbySnapshot> {
        return postJson(`${lobbyPath(lobbyCode)}/ready`, {
            playerid,
            type: "READY_TO_PLAY",
        });
    }

    function makeMove(
        lobbyCode: string,
        playerid: string,
        roundid: string,
        location: number,
    ): Promise<LobbySnapshot> {
        return postJson(`${lobbyPath(lobbyCode)}/move`, {
            playerid,
            roundid,
            location,
        });
    }

    function votePlayAgain(
        lobbyCode: string,
        playerid: string,
    ): Promise<LobbySnapshot> {
        return postJson(`${lobbyPath(lobbyCode)}/play-again`, { playerid });
    }

    function voteEndLobby(
        lobbyCode: string,
        playerid: string,
    ): Promise<LobbySnapshot> {
        return postJson(`${lobbyPath(lobbyCode)}/end`, { playerid });
    }

    function getPlayers(
        page?: number,
        limit?: number,
    ): Promise<ApiResponse<string[]>> {
        return getPage("/history/players", page, limit);
    }

    function getPlayerLobbies(
        username: string,
        page?: number,
        limit?: number,
    ): Promise<ApiResponse<string[]>> {
        const path = `/history/players/${encodeURIComponent(username)}/lobbies`;
        return getPage(path, page, limit);
    }

    function getLobbies(
        page?: number,
        limit?: number,
    ): Promise<ApiResponse<string[]>> {
        return getPage("/history/lobbies", page, limit);
    }

    function getLobbyRounds(
        lobbyCode: string,
        page?: number,
        limit?: number,
    ): Promise<ApiResponse<string[]>> {
        const path = `/history/lobbies/${encodeURIComponent(lobbyCode)}/rounds`;
        return getPage(path, page, limit);
    }

    function getRoundMoves(
        roundId: string,
        page?: number,
        limit?: number,
    ): Promise<ApiResponse<Move[]>> {
        const path = `/history/rounds/${encodeURIComponent(roundId)}`;
        return getPage(path, page, limit);
    }

    return {
        checkHealth,
        createPlayer,
        createLobby,
        joinLobby,
        leaveLobby,
        readyLobby,
        makeMove,
        votePlayAgain,
        voteEndLobby,
        getPlayers,
        getPlayerLobbies,
        getLobbies,
        getLobbyRounds,
        getRoundMoves,
    };
}

export function useApi(): ApiService {
    const request = useApiRequest();
    return useMemo(() => createApiService(request), [request]);
}
