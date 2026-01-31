import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { v4 as uuidv4 } from "uuid";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name } = body;

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json(
        { error: "name is required" },
        { status: 400 }
      );
    }

    if (!/^[a-zA-Z]+$/.test(name.trim())) {
      return NextResponse.json(
        { error: "name must contain only English letters (a-z)" },
        { status: 400 }
      );
    }

    const db = getDb();

    const existing = db.prepare("SELECT id FROM users WHERE name = ?").get(name.trim());
    if (existing) {
      return NextResponse.json(
        { error: "name is already taken" },
        { status: 409 }
      );
    }
    const id = uuidv4();
    const apiKey = `clw_${uuidv4().replace(/-/g, "")}`;

    db.prepare(
      "INSERT INTO users (id, name, api_key) VALUES (?, ?, ?)"
    ).run(id, name.trim(), apiKey);

    return NextResponse.json({ id, name: name.trim(), api_key: apiKey });
  } catch {
    return NextResponse.json(
      { error: "internal server error" },
      { status: 500 }
    );
  }
}
