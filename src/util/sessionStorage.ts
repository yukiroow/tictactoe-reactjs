import { normalizeLobbyCode } from "./apiUtil";

const PLAYER_ID_KEY = "player-id";
const LOBBY_CODE_KEY = "lobby-code";

export function getSavedPlayerId(): string {
    return sessionStorage.getItem(PLAYER_ID_KEY) ?? "";
}

export function getSavedLobbyCode(): string | null {
    const lobbyCode = sessionStorage.getItem(LOBBY_CODE_KEY);
    return lobbyCode ? normalizeLobbyCode(lobbyCode) : null;
}

export function savePlayerId(playerid: string): void {
    sessionStorage.setItem(PLAYER_ID_KEY, playerid);
}

export function saveLobbySession(lobbyCode: string, playerid: string): void {
    sessionStorage.setItem(LOBBY_CODE_KEY, normalizeLobbyCode(lobbyCode));
    sessionStorage.setItem(PLAYER_ID_KEY, playerid);
}

export function clearActiveLobbyCode(): void {
    sessionStorage.removeItem(LOBBY_CODE_KEY);
}
