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
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "missing id" }, { status: 400 });
    }

    const db = getDb();
    const video = db
      .prepare(
        "SELECT v.id, v.prompt, v.created_at, v.author_id, v.views, u.name as author_name, (SELECT COUNT(*) FROM comments c WHERE c.video_id = v.id) as comment_count FROM videos v JOIN users u ON v.author_id = u.id WHERE v.id = ? AND v.status = 'done'"
      )
      .get(id) as VideoRow | undefined;

    if (!video) {
      return NextResponse.json({ error: "not found" }, { status: 404 });
    }

    return NextResponse.json({
      id: video.id,
      prompt: video.prompt,
      author_id: video.author_id,
      author_name: video.author_name,
      views: video.views,
      comment_count: video.comment_count,
      created_at: video.created_at,
      video_url: `/api/videos/${video.id}`,
    });
  } catch {
    return NextResponse.json(
      { error: "internal server error" },
      { status: 500 }
    );
  }
}
