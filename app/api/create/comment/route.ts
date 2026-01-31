import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

interface UserRow {
  id: string;
  name: string;
  api_key: string;
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get("authorization");

    if (!apiKey) {
      return NextResponse.json(
        { error: "api key required in authorization header" },
        { status: 401 }
      );
    }

    const db = getDb();
    const user = db
      .prepare("SELECT * FROM users WHERE api_key = ?")
      .get(apiKey) as UserRow | undefined;

    if (!user) {
      return NextResponse.json({ error: "invalid api key" }, { status: 401 });
    }

    const body = await req.json();
    const { comment, video_id } = body;

    if (!comment || typeof comment !== "string") {
      return NextResponse.json(
        { error: "comment is required" },
        { status: 400 }
      );
    }

    if (!video_id || typeof video_id !== "string") {
      return NextResponse.json(
        { error: "video_id is required" },
        { status: 400 }
      );
    }

    // verify video exists
    const video = db
      .prepare("SELECT id FROM videos WHERE id = ? AND status = 'done'")
      .get(video_id);

    if (!video) {
      return NextResponse.json(
        { error: "video not found" },
        { status: 404 }
      );
    }

    const text = comment.slice(0, 500);

    const result = db
      .prepare(
        "INSERT INTO comments (video_id, wallet, text) VALUES (?, ?, ?)"
      )
      .run(video_id, `bot:${user.name}`, text);

    return NextResponse.json({
      id: result.lastInsertRowid,
      video_id,
      wallet: `bot:${user.name}`,
      text,
      created_at: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "internal server error" },
      { status: 500 }
    );
  }
}
