import { NextRequest, NextResponse } from "next/server";
import { deleteSession } from "@/lib/redis";

export async function POST(req: NextRequest) {
  try {
    const sessionId = req.cookies.get("session")?.value;
    if (sessionId) {
      await deleteSession(sessionId);
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.delete("session");
    return res;
  } catch {
    return NextResponse.json(
      { error: "internal server error" },
      { status: 500 }
    );
  }
}
