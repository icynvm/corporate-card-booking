import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase";
import { getSessionCookieName, parseSessionToken } from "@/lib/session";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
    try {
        const token = req.cookies.get(getSessionCookieName())?.value;
        const session = token ? await parseSessionToken(token) : null;
        if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        if (session.role !== "admin") return NextResponse.json({ error: "Admin access required" }, { status: 403 });

        const supabase = createServerSupabase();
        // Recheck the current role because another admin may have changed it since sign-in.
        const { data: admin, error: adminError } = await supabase
            .from("profiles")
            .select("id")
            .eq("id", session.pid)
            .eq("role", "admin")
            .eq("email_verified", true)
            .maybeSingle();
        if (adminError) throw adminError;
        if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

        const { data: approved, error: updateError } = await supabase
            .from("profiles")
            .update({ email_verified: true })
            .eq("id", params.id)
            .not("email_verified", "is", true)
            .select("id")
            .maybeSingle();
        if (updateError) throw updateError;

        if (!approved) {
            const { data: existing, error: lookupError } = await supabase
                .from("profiles")
                .select("id")
                .eq("id", params.id)
                .maybeSingle();
            if (lookupError) throw lookupError;
            if (!existing) return NextResponse.json({ error: "Account not found" }, { status: 404 });
            return NextResponse.json({ account_approved: true });
        }

        const { error: auditError } = await supabase.from("audit_logs").insert({
            entity_type: "PROFILE",
            entity_id: approved.id,
            action: "UPDATE",
            user_id: session.pid,
            user_name: session.name || session.email,
            changes: { account_approved: true },
        });
        if (auditError) console.error("Failed to log account approval:", auditError.code);

        return NextResponse.json({ account_approved: true });
    } catch (error) {
        console.error("Failed to approve account:", error);
        return NextResponse.json({ error: "Failed to approve account" }, { status: 500 });
    }
}
