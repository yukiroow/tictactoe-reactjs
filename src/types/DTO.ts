import type { LobbySnapshot, Move, PlayerRole, PlayerSlot } from "./Game";

export type ApiResponse<T> = {
    list: T;
    msg: string;
    page: number;
    total: number;
};

export type CreateLobbyResponse = {
    lobbycode: string;
    playerid: string;
    role: PlayerRole;
    slot: PlayerSlot;
    snapshot: LobbySnapshot;
};

export type JoinLobbyResponse = {
    playerid: string;
    role: PlayerRole;
    slot: PlayerSlot | null;
    snapshot: LobbySnapshot;
};

export type LeaveLobbyResponse = {
    lobbycode: string;
    playerid: string;
    closed: boolean;
};

export type HistoryMove = Move;
