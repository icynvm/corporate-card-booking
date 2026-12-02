const SESSION_COOKIE = "cc_session";
const PASSWORD_SECRET = process.env.APPROVAL_SECRET || "dev-session-secret-key-2024";
export const SESSION_MAX_AGE = 3 * 24 * 60 * 60;
const encoder = new TextEncoder();

function encodeBase64Url(bytes: Uint8Array) {
    return btoa(String.fromCharCode(...Array.from(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(value: string) {
    return Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), character => character.charCodeAt(0));
}

function getSigningKey() {
    const secret = process.env.SESSION_SIGNING_SECRET;
    if (!secret || encoder.encode(secret).length < 32 || secret === PASSWORD_SECRET) {
        throw new Error("SESSION_SIGNING_SECRET must be an independent secret of at least 32 bytes");
    }
    return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function createSessionToken(profile: {
    id: string;
    email: string;
    role: string;
    name: string;
    department: string;
}): Promise<string> {
    const payload = {
        pid: profile.id,
        email: profile.email,
        role: profile.role,
        name: profile.name ?? "",
        department: profile.department ?? "",
        exp: Date.now() + SESSION_MAX_AGE * 1000,
    };
    const signedData = `v1.${encodeBase64Url(encoder.encode(JSON.stringify(payload)))}`;
    const signature = await crypto.subtle.sign("HMAC", await getSigningKey(), encoder.encode(signedData));
    return `${signedData}.${encodeBase64Url(new Uint8Array(signature))}`;
}

export async function parseSessionToken(token: string): Promise<{
    pid: string;
    email: string;
    role: string;
    name: string;
    department: string;
} | null> {
    try {
        const format = /^(v1\.[A-Za-z0-9_-]+)\.([A-Za-z0-9_-]{43})$/.exec(token);
        if (!format) return null;

        const [, signedData, signature] = format;
        const valid = await crypto.subtle.verify("HMAC", await getSigningKey(), decodeBase64Url(signature), encoder.encode(signedData));
        if (!valid) return null;

        const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(signedData.slice(3))));
        if (
            !payload ||
            !Number.isSafeInteger(payload.exp) ||
            payload.exp <= Date.now() ||
            typeof payload.pid !== "string" || !payload.pid ||
            typeof payload.email !== "string" || !payload.email ||
            typeof payload.name !== "string" ||
            typeof payload.department !== "string" ||
            !["user", "manager", "admin"].includes(payload.role)
        ) return null;
        return {
            pid: payload.pid,
            email: payload.email,
            role: payload.role,
            name: payload.name,
            department: payload.department,
        };
    } catch {
        return null;
    }
}

export function getSessionCookieName() {
    return SESSION_COOKIE;
}

// Password hashing using Web Crypto (no extra dependencies)
export async function hashPassword(password: string): Promise<string> {
    const data = encoder.encode(password + PASSWORD_SECRET);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
    const computed = await hashPassword(password);
    return computed === hash;
}
