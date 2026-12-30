import type { JoinLobbyResponse } from "./DTO";

export type LobbySession = {
    lobbyCode: string;
    playerid: string;
    role: JoinLobbyResponse["role"];
    snapshot: JoinLobbyResponse["snapshot"];
    lastEvent: string | null;
    isClosed: boolean;
};
