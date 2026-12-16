import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { db, notify } from './db';
import type { Book, Bookmark, Highlight, Session, Word } from './types';

/**
 * Backup = your reading data as one JSON file (PDFs themselves are not included).
 * Restore merges by id, and re-attaches highlights to books by title, so after a reinstall:
 * re-import your PDFs, then restore the backup.
 */
type Backup = {
  app: 'reader';
  version: 1;
  createdAt: number;
  books: Pick<
    Book,
    | 'id'
    | 'title'
    | 'author'
    | 'kind'
    | 'kindConfirmed'
    | 'progress'
    | 'location'
    | 'finishedAt'
    | 'lastOpenedAt'
  >[];
  highlights: Highlight[];
  bookmarks: Bookmark[];
  words: Word[];
  sessions: Session[];
  settings: { key: string; value: string }[];
};

export async function exportBackup() {
  const data: Backup = {
    app: 'reader',
    version: 1,
    createdAt: Date.now(),
    books: db.getAllSync(
      'SELECT id, title, author, kind, kindConfirmed, progress, location, finishedAt, lastOpenedAt FROM books'
    ),
    highlights: db.getAllSync('SELECT * FROM highlights'),
    bookmarks: db.getAllSync('SELECT * FROM bookmarks'),
    words: db.getAllSync('SELECT * FROM words'),
    sessions: db.getAllSync('SELECT * FROM sessions'),
    settings: db.getAllSync('SELECT * FROM settings'),
  };
  const f = new File(Paths.cache, `reader-backup-${new Date().toISOString().slice(0, 10)}.json`);
  if (f.exists) f.delete();
  f.create();
  f.write(JSON.stringify(data));
  if (await Sharing.isAvailableAsync())
    await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: 'Save backup' });
}

/** Returns a short summary of what was restored, or null if cancelled. */
export async function restoreBackup(): Promise<string | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type: ['application/json', '*/*'],
    copyToCacheDirectory: true,
  });
  if (res.canceled) return null;
  const data = JSON.parse(await new File(res.assets[0].uri).text()) as Backup;
  if (data.app !== 'reader') throw new Error('Not a Reader backup file');

  // Map backup book ids -> local book ids (same id, else same title)
  const local = db.getAllSync<{ id: string; title: string }>('SELECT id, title FROM books');
  const byTitle = new Map(local.map((b) => [b.title.toLowerCase(), b.id]));
  const ids = new Set(local.map((b) => b.id));
  const map = new Map<string, string>();
  for (const b of data.books) {
    const to = ids.has(b.id) ? b.id : byTitle.get(b.title.toLowerCase());
    if (!to) continue;
    map.set(b.id, to);
    db.runSync(
      'UPDATE books SET progress = MAX(progress, ?), location = COALESCE(location, ?), finishedAt = COALESCE(finishedAt, ?), kind = ?, kindConfirmed = ? WHERE id = ?',
      b.progress,
      b.location,
      b.finishedAt,
      b.kind,
      b.kindConfirmed,
      to
    );
  }
  let h = 0;
  let skipped = 0;
  db.withTransactionSync(() => {
    for (const x of data.highlights) {
      const to = map.get(x.bookId);
      if (!to) {
        skipped++;
        continue;
      }
      const r = db.runSync(
        `INSERT OR IGNORE INTO highlights (id, bookId, node, start, end, page, text, color, note, later, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        x.id,
        to,
        x.node,
        x.start,
        x.end,
        x.page,
        x.text,
        x.color,
        x.note,
        x.later,
        x.createdAt,
        x.updatedAt
      );
      h += r.changes;
    }
    for (const x of data.bookmarks) {
      const to = map.get(x.bookId);
      if (to)
        db.runSync(
          'INSERT OR IGNORE INTO bookmarks (id, bookId, node, page, label, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
          x.id,
          to,
          x.node,
          x.page,
          x.label,
          x.createdAt
        );
    }
    for (const x of data.words)
      db.runSync(
        'INSERT OR IGNORE INTO words (id, word, definition, context, bookId, learned, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
        x.id,
        x.word,
        x.definition,
        x.context,
        x.bookId ? (map.get(x.bookId) ?? null) : null,
        x.learned,
        x.createdAt
      );
    for (const x of data.sessions)
      db.runSync(
        'INSERT OR IGNORE INTO sessions (id, bookId, startedAt, endedAt, progressFrom, progressTo) VALUES (?, ?, ?, ?, ?, ?)',
        x.id,
        map.get(x.bookId) ?? x.bookId,
        x.startedAt,
        x.endedAt,
        x.progressFrom,
        x.progressTo
      );
    for (const x of data.settings)
      db.runSync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', x.key, x.value);
  });
  (['books', 'highlights', 'bookmarks', 'words', 'sessions', 'settings'] as const).forEach(notify);
  return `Restored ${h} highlights${skipped ? `, ${skipped} wait for their PDFs to be re-imported` : ''}.`;
}
