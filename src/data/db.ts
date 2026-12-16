import * as SQLite from 'expo-sqlite';

/** Single local database. Everything stays on the phone. */
export const db = SQLite.openDatabaseSync('reader.db');

const MIGRATIONS: string[] = [
  // 1: initial schema
  `
  CREATE TABLE IF NOT EXISTS books (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    author TEXT,
    file TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'book',
    kindConfirmed INTEGER NOT NULL DEFAULT 0,
    pages INTEGER NOT NULL DEFAULT 0,
    progress REAL NOT NULL DEFAULT 0,
    location TEXT,
    status TEXT NOT NULL DEFAULT 'processing',
    error TEXT,
    reflowVersion INTEGER NOT NULL DEFAULT 0,
    cover TEXT,
    sizeBytes INTEGER,
    addedAt INTEGER NOT NULL,
    lastOpenedAt INTEGER,
    finishedAt INTEGER
  );
  CREATE TABLE IF NOT EXISTS highlights (
    id TEXT PRIMARY KEY NOT NULL,
    bookId TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    node INTEGER NOT NULL,
    start INTEGER NOT NULL,
    end INTEGER NOT NULL,
    page INTEGER,
    text TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT 'amber',
    note TEXT,
    later INTEGER NOT NULL DEFAULT 0,
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS hl_book ON highlights(bookId, node);
  CREATE TABLE IF NOT EXISTS bookmarks (
    id TEXT PRIMARY KEY NOT NULL,
    bookId TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    node INTEGER,
    page INTEGER,
    label TEXT,
    createdAt INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS words (
    id TEXT PRIMARY KEY NOT NULL,
    word TEXT NOT NULL,
    definition TEXT,
    context TEXT,
    bookId TEXT,
    learned INTEGER NOT NULL DEFAULT 0,
    createdAt INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY NOT NULL,
    bookId TEXT NOT NULL,
    startedAt INTEGER NOT NULL,
    endedAt INTEGER NOT NULL,
    progressFrom REAL NOT NULL,
    progressTo REAL NOT NULL
  );
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  `,
];

export function migrate() {
  db.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = db.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  let v = row?.user_version ?? 0;
  while (v < MIGRATIONS.length) {
    db.withTransactionSync(() => {
      db.execSync(MIGRATIONS[v]);
      db.execSync(`PRAGMA user_version = ${v + 1}`);
    });
    v++;
  }
}

// --- tiny change feed so screens re-query after writes ---
type Topic = 'books' | 'highlights' | 'bookmarks' | 'words' | 'sessions' | 'settings';
const listeners = new Set<(t: Topic) => void>();
export function notify(t: Topic) {
  listeners.forEach((l) => l(t));
}
export function subscribe(l: (t: Topic) => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
export type { Topic };

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
