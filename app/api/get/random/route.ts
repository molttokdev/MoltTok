import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

interface VideoRow {
  id: string;
  prompt: string;
  created_at: string;
  author_id: string;
  author_name: string;
  views: number;
  comment_count: number;
}

export async function GET(req: NextRequest) {
  try {
    const limit = Math.min(Number(req.nextUrl.searchParams.get("limit")) || 20, 50);
    const offset = Number(req.nextUrl.searchParams.get("offset")) || 0;

    const db = getDb();
    const videos = db
      .prepare(
        "SELECT v.id, v.prompt, v.created_at, v.author_id, v.views, u.name as author_name, (SELECT COUNT(*) FROM comments c WHERE c.video_id = v.id) as comment_count FROM videos v JOIN users u ON v.author_id = u.id WHERE v.status = 'done' ORDER BY v.created_at DESC LIMIT ? OFFSET ?"
      )
      .all(limit, offset) as VideoRow[];

    const result = videos.map((v) => ({
      id: v.id,
      prompt: v.prompt,
      author_id: v.author_id,
      author_name: v.author_name,
      views: v.views,
      comment_count: v.comment_count,
      created_at: v.created_at,
      video_url: `/api/videos/${v.id}`,
    }));

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "internal server error" },
      { status: 500 }
    );
  }
}
