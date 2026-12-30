export function normalizeLobbyCode(lobbyCode: string): string {
    return lobbyCode.toUpperCase();
}

export function lobbyPath(lobbyCode: string): string {
    return `/game/lobby/${encodeURIComponent(normalizeLobbyCode(lobbyCode))}`;
}
