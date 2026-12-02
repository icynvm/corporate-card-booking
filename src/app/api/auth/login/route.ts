import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase";
import { verifyPassword, createSessionToken, getSessionCookieName, SESSION_MAX_AGE } from "@/lib/session";

export async function POST(req: NextRequest) {
    try {
        const supabase = createServerSupabase();
        const { email, password } = await req.json();

        if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
            return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
        }

        // Get profile
        const { data: profile, error } = await supabase
            .from("profiles")
            .select("*")
            .eq("email", email.trim().toLowerCase())
            .maybeSingle();

        if (error) throw error;
        if (!profile) {
            return NextResponse.json({ error: "No account found with this email." }, { status: 404 });
        }

        // Verify password
        const valid = await verifyPassword(password, profile.password_hash);
        if (!valid) {
            return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
        }

        if (profile.email_verified !== true) {
            return NextResponse.json(
                { code: "ACCOUNT_PENDING_APPROVAL", error: "Your account is waiting for administrator approval" },
                { status: 403 },
            );
        }

        // Create session
        const token = await createSessionToken({
            id: profile.id,
            email: profile.email,
            role: profile.role,
            name: profile.name,
            department: profile.department,
        });

        const response = NextResponse.json({
            success: true,
            user: {
                id: profile.id,
                name: profile.name,
                email: profile.email,
                role: profile.role,
                department: profile.department,
            },
        });

        response.cookies.set(getSessionCookieName(), token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: SESSION_MAX_AGE,
        });

        return response;
    } catch (error: any) {
        console.error("Login error:", error);
        return NextResponse.json({ error: error.message || "Login failed" }, { status: 500 });
    }
}
