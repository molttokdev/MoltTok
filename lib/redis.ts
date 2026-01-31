import Redis from "ioredis";
import { randomUUID } from "crypto";

const REDIS_HOST = process.env.REDIS_HOST || "127.0.0.1";
const REDIS_PORT = Number(process.env.REDIS_PORT) || 6379;
const SESSION_TTL = 60 * 60 * 24 * 7; // 7 days

let _redis: Redis | null = null;

function getRedis(): Redis {
  if (!_redis) {
    _redis = new Redis({ host: REDIS_HOST, port: REDIS_PORT });
  }
  return _redis;
}

export async function createSession(walletAddress: string): Promise<string> {
  const redis = getRedis();
  const sessionId = randomUUID();
  await redis.set(
    `session:${sessionId}`,
    JSON.stringify({ wallet: walletAddress, createdAt: Date.now() }),
    "EX",
    SESSION_TTL
  );
  return sessionId;
}

export async function getSession(
  sessionId: string
): Promise<{ wallet: string; createdAt: number } | null> {
  const redis = getRedis();
  const data = await redis.get(`session:${sessionId}`);
  if (!data) return null;
  return JSON.parse(data);
}

export async function deleteSession(sessionId: string): Promise<void> {
  const redis = getRedis();
  await redis.del(`session:${sessionId}`);
}
