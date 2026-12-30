const reservedUsernames = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i;

export function normalizeUsername(value: string): string | null {
    const username = value.trim().toLowerCase();
    if (
        !/^[a-z0-9_-]{1,64}$/.test(username) ||
        reservedUsernames.test(username)
    ) {
        return null;
    }
    return username;
}
