import { NextRequest, NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import nacl from "tweetnacl";
import bs58 from "bs58";
import { createSession } from "@/lib/redis";
import { getDb } from "@/lib/db";
import { v4 as uuidv4 } from "uuid";

export async function POST(req: NextRequest) {
  try {
    const { publicKey, signature, message } = await req.json();

    if (!publicKey || !signature || !message) {
      return NextResponse.json(
        { error: "missing publicKey, signature, or message" },
        { status: 400 }
      );
    }

    // verify the signature
    const pubKeyBytes = new PublicKey(publicKey).toBytes();
    const msgBytes = new TextEncoder().encode(message);
    const sigBytes = bs58.decode(signature);

    const valid = nacl.sign.detached.verify(msgBytes, sigBytes, pubKeyBytes);
    if (!valid) {
      return NextResponse.json(
        { error: "invalid signature" },
        { status: 401 }
      );
    }

    // ensure user exists in DB
    const db = getDb();
    const existing = db.prepare("SELECT id FROM users WHERE name = ?").get(publicKey);
    if (!existing) {
      const id = uuidv4();
      const apiKey = `wallet_${uuidv4().replace(/-/g, "")}`;
      db.prepare("INSERT INTO users (id, name, api_key) VALUES (?, ?, ?)").run(id, publicKey, apiKey);
    }

    // create session
    const sessionId = await createSession(publicKey);

    const res = NextResponse.json({ ok: true, wallet: publicKey });
    res.cookies.set("session", sessionId, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return res;
  } catch {
    return NextResponse.json(
      { error: "internal server error" },
      { status: 500 }
    );
  }
}
