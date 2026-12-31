import {
    ApiError,
    ServerUnavailableError,
} from "../hooks/useApiRequest";
import { LobbyConnectionError } from "../services/lobbySocket";

export function isServerUnavailable(error: unknown): boolean {
    return (
        error instanceof ServerUnavailableError ||
        error instanceof LobbyConnectionError ||
        (error instanceof ApiError && error.status >= 500)
    );
}
