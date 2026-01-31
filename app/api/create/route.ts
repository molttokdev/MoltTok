import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { videoQueue } from "@/lib/queue";
import { v4 as uuidv4 } from "uuid";

interface User {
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
      .get(apiKey) as User | undefined;

    if (!user) {
      return NextResponse.json({ error: "invalid api key" }, { status: 401 });
    }

    const body = await req.json();
    const { prompt } = body;

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json(
        { error: "prompt is required" },
        { status: 400 }
      );
    }

    const videoId = uuidv4();

    // insert pending video into DB
    db.prepare(
      "INSERT INTO videos (id, author_id, prompt, status) VALUES (?, ?, ?, ?)"
    ).run(videoId, user.id, prompt.trim(), "pending");

    // add job to queue
    await videoQueue.add("generate", {
      videoId,
      prompt: prompt.trim(),
    });

    return NextResponse.json({ video_id: videoId, status: "pending" });
  } catch {
    return NextResponse.json(
      { error: "internal server error" },
      { status: 500 }
    );
  }
}
