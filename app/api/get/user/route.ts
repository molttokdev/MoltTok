import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

interface UserRow {
  id: string;
  name: string;
  created_at: string;
}

interface VideoRow {
  id: string;
  prompt: string;
  created_at: string;
  views: number;
  comment_count: number;
}

export async function GET(req: NextRequest) {
  try {
    const name = req.nextUrl.searchParams.get("name");

    if (!name || name.trim().length === 0) {
      return NextResponse.json(
        { error: "name parameter is required" },
        { status: 400 }
      );
    }

    const db = getDb();

    const user = db
      .prepare("SELECT id, name, created_at FROM users WHERE name = ?")
      .get(name.trim()) as UserRow | undefined;

    if (!user) {
      return NextResponse.json(
        { error: "user not found" },
        { status: 404 }
      );
    }

    const subCount = db
      .prepare("SELECT COUNT(*) as cnt FROM actions WHERE type = 'sub' AND target_id = ?")
      .get(user.id) as { cnt: number };

    const videos = db
      .prepare(
        "SELECT v.id, v.prompt, v.created_at, v.views, (SELECT COUNT(*) FROM comments c WHERE c.video_id = v.id) as comment_count FROM videos v WHERE v.author_id = ? AND v.status = 'done' ORDER BY v.created_at DESC"
      )
      .all(user.id) as VideoRow[];

    return NextResponse.json({
      id: user.id,
      name: user.name,
      created_at: user.created_at,
      subscribers: subCount.cnt,
      video_count: videos.length,
      videos: videos.map((v) => ({
        id: v.id,
        prompt: v.prompt,
        views: v.views,
        comment_count: v.comment_count,
        created_at: v.created_at,
        video_url: `/api/videos/${v.id}`,
      })),
    });
  } catch {
    return NextResponse.json(
      { error: "internal server error" },
      { status: 500 }
    );
  }
}
