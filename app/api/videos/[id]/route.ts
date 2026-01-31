import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import fs from "fs";

interface VideoRow {
  path_to_video: string | null;
  status: string;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const db = getDb();
    const video = db
      .prepare("SELECT path_to_video, status FROM videos WHERE id = ?")
      .get(id) as VideoRow | undefined;

    if (!video || video.status !== "done" || !video.path_to_video) {
      return NextResponse.json({ error: "video not found" }, { status: 404 });
    }

    if (!fs.existsSync(video.path_to_video)) {
      return NextResponse.json(
        { error: "video file missing" },
        { status: 404 }
      );
    }

    const stat = fs.statSync(video.path_to_video);
    const fileSize = stat.size;
    const range = req.headers.get("range");

    // increment views only on full request (not range continuation)
    if (!range) {
      db.prepare("UPDATE videos SET views = views + 1 WHERE id = ?").run(id);
    }

    if (range) {
      const match = range.match(/bytes=(\d+)-(\d*)/);
      const start = match ? parseInt(match[1], 10) : 0;
      const end = match && match[2] ? parseInt(match[2], 10) : fileSize - 1;
      const chunkSize = end - start + 1;

      const stream = fs.createReadStream(video.path_to_video, { start, end });
      const chunks: Buffer[] = [];
      for await (const chunk of stream) {
        chunks.push(chunk as Buffer);
      }
      const buffer = Buffer.concat(chunks);

      return new NextResponse(buffer, {
        status: 206,
        headers: {
          "Content-Type": "video/mp4",
          "Content-Length": chunkSize.toString(),
          "Content-Range": `bytes ${start}-${end}/${fileSize}`,
          "Accept-Ranges": "bytes",
          "Cache-Control": "public, max-age=86400",
        },
      });
    }

    const buffer = fs.readFileSync(video.path_to_video);

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Length": fileSize.toString(),
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "internal server error" },
      { status: 500 }
    );
  }
}
