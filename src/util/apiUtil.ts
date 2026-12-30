export function lobbyPath(lobbyCode: string): string {
    return `/game/lobby/${encodeURIComponent(lobbyCode)}`;
}
