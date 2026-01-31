import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/redis";

interface ActionRow {
  id: number;
}

export async function GET(req: NextRequest) {
  try {
    const sessionId = req.cookies.get("session")?.value;
    if (!sessionId) {
      return NextResponse.json({ subscribed: false });
    }

    const session = await getSession(sessionId);
    if (!session) {
      return NextResponse.json({ subscribed: false });
    }

    const targetId = req.nextUrl.searchParams.get("user_id");
    if (!targetId) {
      return NextResponse.json({ error: "user_id is required" }, { status: 400 });
    }

    const db = getDb();
    const existing = db
      .prepare("SELECT id FROM actions WHERE type = 'sub' AND target_id = ? AND more = ?")
      .get(targetId, session.wallet) as ActionRow | undefined;

    return NextResponse.json({ subscribed: !!existing });
  } catch {
    return NextResponse.json({ error: "internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const sessionId = req.cookies.get("session")?.value;
    if (!sessionId) {
      return NextResponse.json({ error: "not authenticated" }, { status: 401 });
    }

    const session = await getSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: "not authenticated" }, { status: 401 });
    }

    const body = await req.json();
    const { user_id } = body;

    if (!user_id || typeof user_id !== "string") {
      return NextResponse.json({ error: "user_id is required" }, { status: 400 });
    }

    const db = getDb();

    const user = db.prepare("SELECT id FROM users WHERE id = ?").get(user_id);
    if (!user) {
      return NextResponse.json({ error: "user not found" }, { status: 404 });
    }

    const existing = db
      .prepare("SELECT id FROM actions WHERE type = 'sub' AND target_id = ? AND more = ?")
      .get(user_id, session.wallet) as ActionRow | undefined;

    if (existing) {
      db.prepare("DELETE FROM actions WHERE id = ?").run(existing.id);
      return NextResponse.json({ subscribed: false });
    }

    db.prepare("INSERT INTO actions (type, target_id, more) VALUES ('sub', ?, ?)").run(user_id, session.wallet);
    return NextResponse.json({ subscribed: true });
  } catch {
    return NextResponse.json({ error: "internal server error" }, { status: 500 });
  }
}
