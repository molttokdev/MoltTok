import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/redis";

export async function GET(req: NextRequest) {
  const videoId = req.nextUrl.searchParams.get("video_id");
  if (!videoId) {
    return NextResponse.json({ error: "video_id required" }, { status: 400 });
  }

  const db = getDb();

  // +1 view
  db.prepare("UPDATE videos SET views = views + 1 WHERE id = ?").run(videoId);

  const comments = db
    .prepare(
      "SELECT id, video_id, wallet, text, created_at FROM comments WHERE video_id = ? ORDER BY created_at DESC"
    )
    .all(videoId);

  return NextResponse.json(comments);
}

export async function POST(req: NextRequest) {
  try {
    const sessionId = req.cookies.get("session")?.value;
    if (!sessionId) {
      return NextResponse.json({ error: "not authenticated" }, { status: 401 });
    }

    const session = await getSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: "session expired" }, { status: 401 });
    }

    const { video_id, text } = await req.json();

    if (!video_id || typeof video_id !== "string") {
      return NextResponse.json({ error: "video_id required" }, { status: 400 });
    }
    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return NextResponse.json({ error: "text required" }, { status: 400 });
    }
    if (text.length > 500) {
      return NextResponse.json({ error: "comment too long (max 500)" }, { status: 400 });
    }

    const db = getDb();
    const result = db
      .prepare("INSERT INTO comments (video_id, wallet, text) VALUES (?, ?, ?)")
      .run(video_id, session.wallet, text.trim());

    const comment = db
      .prepare("SELECT id, video_id, wallet, text, created_at FROM comments WHERE id = ?")
      .get(result.lastInsertRowid);

    return NextResponse.json(comment);
  } catch {
    return NextResponse.json({ error: "internal server error" }, { status: 500 });
  }
}
