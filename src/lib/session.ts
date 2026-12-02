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

export function generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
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

export async function sendOTPEmail(email: string, code: string, name?: string, fromEmail?: string, resendApiKey?: string) {
    const activeResendKey = resendApiKey || process.env.RESEND_API_KEY;
    
    if (!activeResendKey || activeResendKey.startsWith("re_xxxx") || activeResendKey === "re_dummy_key_for_build") {
        console.log(`[DEV] OTP for ${email}: ${code}`);
        return { success: true, dev: true, code };
    }

    const { Resend } = await import("resend");
    const resend = new Resend(activeResendKey);

    const { data, error } = await resend.emails.send({
        from: fromEmail || "Card Booking System <support@booking.kie-ra.online>",
        to: email,
        subject: `Your verification code: ${code}`,
        html: `
            <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; background: #f8fafc; padding: 32px;">
                <div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 24px 32px; border-radius: 16px 16px 0 0; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 20px;">Corporate Card Booking</h1>
                    <p style="color: rgba(255,255,255,0.8); margin: 4px 0 0; font-size: 13px;">Email Verification Code</p>
                </div>
                <div style="background: white; padding: 32px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 24px rgba(0,0,0,0.06); text-align: center;">
                    ${name ? `<p style="color: #64748b; margin-bottom: 8px;">Hello, ${name}</p>` : ""}
                    <p style="color: #334155; font-size: 16px; margin-bottom: 24px;">Your verification code is:</p>
                    <div style="background: #f1f5f9; border-radius: 12px; padding: 20px; display: inline-block; min-width: 200px;">
                        <span style="font-size: 36px; font-weight: 700; letter-spacing: 8px; color: #1e293b;">${code}</span>
                    </div>
                    <p style="margin-top: 24px; font-size: 13px; color: #94a3b8;">This code expires in 10 minutes.</p>
                </div>
            </div>`,
    });

    if (error) {
        console.error("Resend OTP Error details:", {
            error,
            email,
            from: fromEmail || "Card Booking System <support@booking.kie-ra.online>",
            apiKeyUsed: activeResendKey ? `${activeResendKey.slice(0, 7)}...` : "none"
        });
        throw new Error(error.message ? `OTP Email Error: ${error.message}` : "Failed to send verification email. Please check your admin configuration.");
    }

    return { success: true };
}
