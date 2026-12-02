import { NextResponse } from "next/server";

export function POST() {
    return NextResponse.json(
        { error: "Email verification has been replaced by administrator approval" },
        { status: 410 },
    );
}
