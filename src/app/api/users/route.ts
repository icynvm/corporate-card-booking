import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase";
import { parseSessionToken, getSessionCookieName } from "@/lib/session";

export const dynamic = 'force-dynamic';

// Helper to get session from cookie
function getSession(req: NextRequest) {
    const token = req.cookies.get(getSessionCookieName())?.value;
    if (!token) return null;
    return parseSessionToken(token);
}

// GET: Fetch all users (profiles)
export async function GET(req: NextRequest) {
    try {
        const session = await getSession(req);
        // Only allow admins to fetch all users
        if (!session || session.role !== "admin") {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const supabase = createServerSupabase();
        
        const { data, error } = await supabase
            .from("profiles")
            .select("id,name,email,department,contact_no,role,created_at,email_verified")
            .order("email_verified", { ascending: true, nullsFirst: true })
            .order("created_at", { ascending: false });

        if (error) throw error;
        
        return NextResponse.json((data || []).map(({ email_verified, ...profile }) => ({
            ...profile,
            account_approved: email_verified === true,
        })));
    } catch (error) {
        console.error("Failed to fetch users:", error);
        return NextResponse.json(
            { error: "Failed to fetch users" },
            { status: 500 }
        );
    }
}
