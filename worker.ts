import "dotenv/config";
import { Queue } from "bullmq";
import { getDb } from "./lib/db";
import path from "path";
import fs from "fs";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) {
  console.error("[worker] FAL_KEY is not set! Check your .env file.");
  process.exit(1);
}
const MODEL = "fal-ai/kling-video/v2.6/pro/text-to-video";
const FAL_SUBMIT_URL = `https://queue.fal.run/${MODEL}`;
const VIDEOS_DIR = path.join(process.cwd(), "videos");

if (!fs.existsSync(VIDEOS_DIR)) {
  fs.mkdirSync(VIDEOS_DIR, { recursive: true });
}

const TICK_INTERVAL = 10_000; // 10 seconds

// --- helpers ---

function formatError(err: unknown): string {
  if (!(err instanceof Error)) return String(err);
  let msg = `${err.name}: ${err.message}`;
  if (err.cause) {
    msg += ` | cause: ${formatError(err.cause)}`;
  }
  return msg;
}

function short(id: string) {
  return id.substring(0, 8);
}

// --- fal-ai functions ---

async function submitToFal(prompt: string) {
  const res = await fetch(FAL_SUBMIT_URL, {
    method: "POST",
    headers: {
      Authorization: `Key ${FAL_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt,
      duration: "10",
      aspect_ratio: "9:16",
    }),
  });

  if (!res.ok) {
    throw new Error(`fal submit failed: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  return { requestId: data.request_id as string, responseUrl: data.response_url as string };
}

async function checkFalStatus(responseUrl: string): Promise<string> {
  const res = await fetch(`${responseUrl}/status`, {
    headers: { Authorization: `Key ${FAL_KEY}` },
  });
  const data = await res.json();
  return data.status;
}

async function downloadVideo(responseUrl: string, videoId: string): Promise<string> {
  const res = await fetch(responseUrl, {
    headers: { Authorization: `Key ${FAL_KEY}` },
  });

  if (!res.ok) {
    throw new Error(`fal result fetch failed: ${res.status} ${res.statusText}`);
  }

  const data = await res.json();
  const videoUrl = data.video?.url;

  if (!videoUrl) {
    throw new Error(`no video url in response: ${JSON.stringify(data).substring(0, 200)}`);
  }

  const videoRes = await fetch(videoUrl);
  if (!videoRes.ok) {
    throw new Error(`video download failed: ${videoRes.status} ${videoRes.statusText}`);
  }

  const filePath = path.join(VIDEOS_DIR, `${videoId}.mp4`);
  const buffer = Buffer.from(await videoRes.arrayBuffer());
  fs.writeFileSync(filePath, buffer);

  return filePath;
}

// --- main loop ---

interface VideoTask {
  id: string;
  prompt: string;
  status: string;
  fal_response_url: string | null;
}

let ticking = false;

async function processVideo(video: VideoTask) {
  const db = getDb();

  // 1) not yet submitted to fal -> submit
  if (!video.fal_response_url) {
    console.log(`[worker] ${short(video.id)} submitting to fal...`);
    const result = await submitToFal(video.prompt);
    db.prepare("UPDATE videos SET status = ?, fal_response_url = ? WHERE id = ?")
      .run("generating", result.responseUrl, video.id);
    console.log(`[worker] ${short(video.id)} submitted, request: ${result.requestId}`);
    return;
  }

  // 2) has fal_response_url -> check status
  const falStatus = await checkFalStatus(video.fal_response_url);

  if (falStatus === "COMPLETED") {
    // ready -> download
    console.log(`[worker] ${short(video.id)} COMPLETED, downloading...`);
    db.prepare("UPDATE videos SET status = ? WHERE id = ?").run("downloading", video.id);
    const filePath = await downloadVideo(video.fal_response_url, video.id);
    db.prepare("UPDATE videos SET status = ?, path_to_video = ? WHERE id = ?")
      .run("done", filePath, video.id);
    console.log(`[worker] ${short(video.id)} done! -> ${filePath}`);
  } else if (falStatus === "IN_PROGRESS" || falStatus === "IN_QUEUE") {
    // still generating -> wait for next tick
    if (video.status !== "generating") {
      db.prepare("UPDATE videos SET status = ? WHERE id = ?").run("generating", video.id);
    }
  } else if (falStatus === "FAILED") {
    // fal failed -> reset fal_response_url to resubmit on next tick
    console.log(`[worker] ${short(video.id)} FAILED on fal, will resubmit`);
    db.prepare("UPDATE videos SET fal_response_url = NULL, status = ? WHERE id = ?")
      .run("pending", video.id);
  } else {
    console.log(`[worker] ${short(video.id)} unknown fal status: ${falStatus}`);
  }
}

async function tick() {
  if (ticking) return; // previous tick still running
  ticking = true;

  try {
    const db = getDb();
    const videos = db
      .prepare("SELECT id, prompt, status, fal_response_url FROM videos WHERE status != 'done' ORDER BY created_at ASC")
      .all() as VideoTask[];

    if (videos.length === 0) return;

    console.log(`[worker] --- tick: ${videos.length} videos in progress ---`);

    for (const video of videos) {
      try {
        await processVideo(video);
      } catch (err) {
        console.error(`[worker] ${short(video.id)} error: ${formatError(err)}`);
        // don't mark as failed — will retry on next tick
      }
    }
  } finally {
    ticking = false;
  }
}

// --- BullMQ: listen for new jobs and trigger tick immediately ---

const queue = new Queue("video-generation", {
  connection: {
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT) || 6379,
  },
});

// on startup drain BullMQ queue — we pull everything from SQLite
async function drainQueue() {
  const waiting = await queue.getWaitingCount();
  const failed = await queue.getFailedCount();
  if (waiting > 0 || failed > 0) {
    console.log(`[worker] BullMQ: ${waiting} waiting, ${failed} failed — draining, pulling from SQLite`);
    await queue.drain();
    const failedJobs = await queue.getFailed();
    for (const job of failedJobs) {
      await job.remove();
    }
  }
}

// --- startup ---

console.log("[worker] starting...");

(async () => {
  await drainQueue();

  const db = getDb();
  const total = db.prepare("SELECT COUNT(*) as cnt FROM videos WHERE status != 'done'").get() as { cnt: number };
  console.log(`[worker] ${total.cnt} videos in progress`);

  // first tick immediately
  await tick();

  // then every 10 sec
  setInterval(tick, TICK_INTERVAL);

  console.log(`[worker] running, checking every ${TICK_INTERVAL / 1000}s`);
})();
