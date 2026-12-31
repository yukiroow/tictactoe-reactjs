const API_BASE_URL = import.meta.env.VITE_API_URL;
const REQUEST_TIMEOUT_MS = 10_000;
const ACCEPT_HEADERS = { Accept: "application/json" };
const JSON_HEADERS = {
    ...ACCEPT_HEADERS,
    "Content-Type": "application/json",
};

type RequestOptions = Pick<RequestInit, "method" | "body" | "signal">;

export class ApiError extends Error {
    readonly status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = "ApiError";
        this.status = status;
    }
}

export class ServerUnavailableError extends Error {
    constructor(message: string, cause: unknown) {
        super(message, { cause });
        this.name = "ServerUnavailableError";
    }
}

function getErrorMessage(data: unknown, status: number): string {
    if (
        typeof data === "object" &&
        data !== null &&
        "msg" in data &&
        typeof data.msg === "string"
    ) {
        return data.msg;
    }

    return `Request failed with HTTP ${status}.`;
}

async function fetchResponse(
    path: string,
    init: RequestOptions,
): Promise<Response> {
    try {
        return await fetch(`${API_BASE_URL}${path}`, {
            ...init,
            headers: init.body === undefined ? ACCEPT_HEADERS : JSON_HEADERS,
            signal: init.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
    } catch (error) {
        if (error instanceof DOMException && error.name === "TimeoutError") {
            throw new ServerUnavailableError(
                "The server took too long to respond. Please try again.",
                error,
            );
        }

        throw new ServerUnavailableError(
            "Could not reach the game server. Please try again.",
            error,
        );
    }
}

async function readResponseData(
    response: Response,
): Promise<{ hasBody: boolean; data: unknown }> {
    const text = await response.text();
    if (!text) {
        return { hasBody: false, data: undefined };
    }

    try {
        return { hasBody: true, data: JSON.parse(text) as unknown };
    } catch {
        return { hasBody: true, data: undefined };
    }
}

async function request<T>(path: string, init: RequestOptions = {}): Promise<T> {
    const response = await fetchResponse(path, init);
    const { hasBody, data } = await readResponseData(response);

    if (!response.ok) {
        throw new ApiError(
            getErrorMessage(data, response.status),
            response.status,
        );
    }

    if (!hasBody) {
        return undefined as T;
    }
    if (data === undefined) {
        throw new ApiError(
            "The server returned an invalid response.",
            response.status,
        );
    }
    return data as T;
}

export function useApiRequest() {
    return request;
}
