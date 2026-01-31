import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "clawtok.db");

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.pragma("journal_mode = WAL");
    _db.pragma("foreign_keys = ON");
    initTables(_db);
    migrate(_db);
  }
  return _db;
}

function migrate(db: Database.Database) {
  const cols = db.prepare("PRAGMA table_info(videos)").all() as { name: string }[];
  if (!cols.find((c) => c.name === "views")) {
    db.exec("ALTER TABLE videos ADD COLUMN views INTEGER NOT NULL DEFAULT 0");
  }
}

function initTables(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      api_key TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY,
      author_id TEXT NOT NULL REFERENCES users(id),
      prompt TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      fal_response_url TEXT,
      views INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      path_to_video TEXT
    );

    CREATE TABLE IF NOT EXISTS actions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('like', 'sub', 'comment')),
      target_id TEXT NOT NULL,
      more TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id TEXT NOT NULL REFERENCES videos(id),
      wallet TEXT NOT NULL,
      text TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}
