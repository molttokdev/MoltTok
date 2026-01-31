import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/redis";

export async function GET(req: NextRequest) {
  try {
    const sessionId = req.cookies.get("session")?.value;
    if (!sessionId) {
      return NextResponse.json({ wallet: null });
    }

    const session = await getSession(sessionId);
    if (!session) {
      return NextResponse.json({ wallet: null });
    }

    return NextResponse.json({ wallet: session.wallet });
  } catch {
    return NextResponse.json({ wallet: null });
  }
}
