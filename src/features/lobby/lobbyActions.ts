import type { ApiService } from "../../services/api";
import type {
    LobbyConnection,
    LobbySocketHandlers,
} from "../../services/lobbySocket";
import { connectToLobby } from "../../services/lobbySocket";
import type { LobbySession } from "../../types/Session";
import {
    clearActiveLobbyCode,
    getSavedLobbyCode,
    getSavedPlayerId,
    saveLobbySession,
    savePlayerId,
} from "../../util/sessionStorage";
import type { EntryMode } from "../../types/entryTypes";
import type { JoinLobbyResponse } from "../../types/DTO";
import { ApiError } from "../../hooks/useApiRequest";
import { normalizeLobbyCode } from "../../util/apiUtil";

type EnterLobbySessionOptions = {
    mode: EntryMode;
    playerid: string;
    lobbyCode: string;
    api: ApiService;
    handlers: LobbySocketHandlers;
};

async function cleanPreviousLobby(
    api: ApiService,
    mode: EntryMode,
    targetLobbyCode: string,
): Promise<void> {
    const previousLobbyCode = getSavedLobbyCode();
    const previousPlayerId = getSavedPlayerId();
    const isRejoiningSavedLobby =
        mode === "joinLobby" && previousLobbyCode === targetLobbyCode;

    if (!previousLobbyCode || !previousPlayerId || isRejoiningSavedLobby) {
        return;
    }

    try {
        await api.leaveLobby(previousLobbyCode, previousPlayerId);
    } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 404) {
            throw error;
        }
    }
    clearActiveLobbyCode();
}

async function createLobbySession(
    api: ApiService,
    playerid: string,
    handlers: LobbySocketHandlers,
): Promise<{
    lobbyCode: string;
    joinedLobby: JoinLobbyResponse;
    connection: LobbyConnection;
}> {
    const createdLobby = await api.createLobby(playerid);
    const lobbyCode = normalizeLobbyCode(createdLobby.lobbycode);
    const connection = await connectToLobby(lobbyCode, playerid, handlers);

    return { lobbyCode, joinedLobby: createdLobby, connection };
}

async function joinLobbySession(
    api: ApiService,
    playerid: string,
    lobbyCode: string,
    handlers: LobbySocketHandlers,
): Promise<{
    lobbyCode: string;
    joinedLobby: JoinLobbyResponse;
    connection: LobbyConnection;
}> {
    const joinedLobby = await api.joinLobby(lobbyCode, playerid);
    const connection = await connectToLobby(lobbyCode, playerid, handlers);

    return { lobbyCode, joinedLobby, connection };
}

export async function enterLobbySession({
    mode,
    playerid,
    lobbyCode,
    api,
    handlers,
}: EnterLobbySessionOptions): Promise<{
    session: LobbySession;
    connection: LobbyConnection;
}> {
    let createdLobbyCode: string | null = null;
    let joinedLobbyCode: string | null = null;
    let connection: LobbyConnection | null = null;

    try {
        let targetLobbyCode = normalizeLobbyCode(lobbyCode);
        await cleanPreviousLobby(api, mode, targetLobbyCode);

        await api.createPlayer(playerid);
        savePlayerId(playerid);

        let joinedLobby: JoinLobbyResponse;
        if (mode === "createLobby") {
            const createdLobby = await createLobbySession(
                api,
                playerid,
                handlers,
            );
            targetLobbyCode = createdLobby.lobbyCode;
            createdLobbyCode = targetLobbyCode;
            connection = createdLobby.connection;
            joinedLobby = createdLobby.joinedLobby;
        } else {
            const joined = await joinLobbySession(
                api,
                playerid,
                targetLobbyCode,
                handlers,
            );
            joinedLobby = joined.joinedLobby;
            joinedLobbyCode = targetLobbyCode;
            connection = joined.connection;
        }
        const session: LobbySession = {
            lobbyCode: targetLobbyCode,
            playerid,
            role: joinedLobby.role,
            snapshot: joinedLobby.snapshot,
            lastEvent: null,
            isClosed: joinedLobby.snapshot.state === "CLOSED",
        };
        saveLobbySession(targetLobbyCode, playerid);
        return { session, connection };
    } catch (error) {
        await connection?.disconnect().catch(() => {});
        if (createdLobbyCode) {
            await api.leaveLobby(createdLobbyCode, playerid).catch(() => {});
        } else if (joinedLobbyCode) {
            await api.leaveLobby(joinedLobbyCode, playerid).catch(() => {});
        }
        throw error;
    }
}

export async function leaveLobbySession(
    api: ApiService,
    lobby: LobbySession,
    connection: LobbyConnection | null,
): Promise<void> {
    try {
        await api.leaveLobby(lobby.lobbyCode, lobby.playerid);
    } catch (error) {
        const lobbyAlreadyClosed =
            error instanceof ApiError && error.status === 404;
        if (!lobby.isClosed && !lobbyAlreadyClosed) {
            throw error;
        }
    }

    await connection?.disconnect();
    clearActiveLobbyCode();
}

export async function closeLobbySession(
    api: ApiService,
    lobbyCode: string,
    playerid: string | null,
    connection: LobbyConnection | null,
): Promise<void> {
    if (playerid) {
        await api.leaveLobby(lobbyCode, playerid).catch(() => {});
    }
    await connection?.disconnect().catch(() => {});
    if (getSavedLobbyCode() === lobbyCode) {
        clearActiveLobbyCode();
    }
}
