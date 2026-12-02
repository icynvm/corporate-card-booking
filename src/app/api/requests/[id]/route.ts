import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase";
import { parseSessionToken, getSessionCookieName } from "@/lib/session";

// Helper to get session from cookie
function getSession(req: NextRequest) {
    const token = req.cookies.get(getSessionCookieName())?.value;
    if (!token) return null;
    return parseSessionToken(token);
}

export async function GET(
    req: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getSession(req);
        if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const requestId = params.id;
        if (!requestId) return NextResponse.json({ error: "Request ID is required" }, { status: 400 });

        const supabase = createServerSupabase();
        const { data, error } = await supabase
            .from("requests")
            .select("*, profiles(*), projects(*), receipts(*), request_payments(*)")
            .eq("id", requestId)
            .single();

        if (error) throw error;
        if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });

        // Ensure user can only see their own request, unless admin or manager
        if (session.role !== "admin" && session.role !== "manager" && data.user_id !== session.pid) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        return NextResponse.json(data);
    } catch (error: any) {
        console.error("Failed to fetch request:", error);
        return NextResponse.json({ error: "Failed to fetch request" }, { status: 500 });
    }
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getSession(req);
        if (!session || session.role !== "admin") {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const requestId = params.id;
        if (!requestId) {
            return NextResponse.json({ error: "Request ID is required" }, { status: 400 });
        }

        const supabase = createServerSupabase();

        // 1. Delete associated data first if not handled by CASCADE
        // (Audit logs are usually kept, but payments and receipts might need cleanup)
        
        // Delete payments
        await supabase.from("request_payments").delete().eq("request_id", requestId);
        
        // Delete the request itself
        const { error: deleteError } = await supabase
            .from("requests")
            .delete()
            .eq("id", requestId);

        if (deleteError) throw deleteError;

        // Log the deletion
        await supabase.from("audit_logs").insert({
            entity_type: "REQUEST",
            entity_id: requestId,
            action: "DELETE",
            user_name: session.name || session.email || "Admin",
            changes: { info: "Request deleted by admin" },
        });

        return NextResponse.json({ success: true, message: "Request deleted successfully" });
    } catch (error: any) {
        console.error("Failed to delete request:", error);
        return NextResponse.json(
            { error: error.message || "Failed to delete request" },
            { status: 500 }
        );
    }
}

const cleanText = (text: string = "") =>
  text
    .normalize("NFC")
    .replace(/([\u0E48-\u0E4C])([\u0E31-\u0E3A])/g, "$2$1")
    .replace(/า([\u0E48-\u0E4C])/g, "$1า")
    .replace(/\u0E33\u0E32/g, "\u0E33");

export async function PUT(
    req: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getSession(req);
        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const requestId = params.id;
        if (!requestId) {
            return NextResponse.json({ error: "Request ID is required" }, { status: 400 });
        }

        const { 
            objective, 
            project_name, 
            amount, 
            contact_no, 
            email, 
            billing_type, 
            start_date, 
            end_date, 
            fullName, 
            full_name = fullName,
            department,
            project_id,
            promotional_channels, 
            bookingDate, 
            effectiveDate,
            booking_date = bookingDate,
            effective_date = effectiveDate,
            req_id,
            account_code,
            event_id,
            event_details,
            credit_card_no
        } = await req.json();

        const supabase = createServerSupabase();

        const { data: currentRequest, error: lookupError } = await supabase
            .from("requests")
            .select("user_id")
            .eq("id", requestId)
            .single();

        if (lookupError && lookupError.code !== "PGRST116") throw lookupError;
        if (!currentRequest) {
            return NextResponse.json({ error: "Request not found" }, { status: 404 });
        }
        if (session.role !== "admin" && session.role !== "manager" && currentRequest.user_id !== session.pid) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const updatePayload: Record<string, unknown> = {};
        if (objective !== undefined) updatePayload.objective = cleanText(objective);
        if (project_name !== undefined) updatePayload.project_name = cleanText(project_name);
        if (full_name !== undefined) updatePayload.full_name = full_name === null ? null : cleanText(full_name);
        if (department !== undefined) updatePayload.department = department === null ? null : cleanText(department);
        if (project_id !== undefined) updatePayload.project_id = project_id || null;
        if (amount !== undefined) updatePayload.amount = typeof amount === "string" ? parseFloat(amount) : amount;
        if (contact_no !== undefined) updatePayload.contact_no = cleanText(contact_no);
        if (email !== undefined) updatePayload.email = cleanText(email);
        if (billing_type !== undefined) updatePayload.billing_type = billing_type;
        if (start_date !== undefined) updatePayload.start_date = start_date;
        if (end_date !== undefined) updatePayload.end_date = end_date;
        if (promotional_channels !== undefined) updatePayload.promotional_channels = promotional_channels;
        if (booking_date !== undefined) updatePayload.booking_date = booking_date || null;
        if (effective_date !== undefined) updatePayload.effective_date = effective_date || null;
        if (req_id !== undefined) updatePayload.req_id = req_id; // This is the REQ-XXXX identifier
        const firstEvent = Array.isArray(event_details) ? event_details[0] : undefined;
        const primaryEventId = firstEvent?.eventId ?? firstEvent?.reqId ?? event_id;
        const primaryAccountCode = firstEvent?.accountCode ?? account_code;
        if (primaryEventId !== undefined) updatePayload.event_id = primaryEventId || null;
        if (primaryAccountCode !== undefined) updatePayload.account_code = primaryAccountCode || null;
        if (event_details !== undefined) {
            updatePayload.event_details = event_details;
        }
        if (credit_card_no !== undefined) updatePayload.credit_card_no = credit_card_no;

        const { error: updateError } = await supabase
            .from("requests")
            .update(updatePayload)
            .eq("id", requestId);

        if (updateError) throw updateError;

        // Log the update
        await supabase.from("audit_logs").insert({
            entity_type: "REQUEST",
            entity_id: requestId,
            action: "UPDATE",
            user_name: session.name || session.email || "User",
            changes: updatePayload,
        });

        return NextResponse.json({ success: true, message: "Request updated successfully" });
    } catch (error: any) {
        console.error("Failed to update request:", error);
        return NextResponse.json(
            { error: error.message || "Failed to update request" },
            { status: 500 }
        );
    }
}
