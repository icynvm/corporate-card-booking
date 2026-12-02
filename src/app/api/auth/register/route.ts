import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase";
import { hashPassword } from "@/lib/session";

const registrationSchema = z.object({
    name: z.string().trim().min(1, "Full name is required"),
    email: z.string().trim().email("Valid email is required").toLowerCase(),
    password: z.string().min(6, "Password must be at least 6 characters"),
    department: z.string().trim().min(1, "Department is required"),
});

export async function POST(req: NextRequest) {
    try {
        const input = registrationSchema.safeParse(await req.json());
        if (!input.success) {
            return NextResponse.json({ error: input.error.issues[0].message }, { status: 400 });
        }

        const { name, email, password, department } = input.data;
        const supabase = createServerSupabase();
        const { data: existing, error: lookupError } = await supabase
            .from("profiles")
            .select("id")
            .eq("email", email)
            .maybeSingle();
        if (lookupError) throw lookupError;

        if (existing) {
            return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
        }

        const { data: profile, error: createError } = await supabase
            .from("profiles")
            .insert({
                name,
                email,
                department,
                password_hash: await hashPassword(password),
                role: "user",
                // The existing column now serves as the account activation flag.
                email_verified: false,
            })
            .select("id")
            .single();

        if (createError?.code === "23505") {
            return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
        }
        if (createError) throw createError;

        return NextResponse.json({ success: true, status: "PENDING_APPROVAL", profileId: profile.id });
    } catch (error) {
        console.error("Registration failed:", error);
        return NextResponse.json({ error: "Registration failed" }, { status: 500 });
    }
}
