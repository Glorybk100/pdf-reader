import { db, notify, uid } from './db';
import type { Book, Location } from './types';

export const books = {
  all: () =>
    db.getAllSync<Book>('SELECT * FROM books ORDER BY COALESCE(lastOpenedAt, addedAt) DESC'),
  get: (id: string) => db.getFirstSync<Book>('SELECT * FROM books WHERE id = ?', id),
  current: () =>
    db.getFirstSync<Book>(
      `SELECT * FROM books WHERE lastOpenedAt IS NOT NULL AND finishedAt IS NULL AND status = 'ready'
       ORDER BY lastOpenedAt DESC LIMIT 1`
    ),
  reading: () =>
    db.getAllSync<Book>(
      `SELECT * FROM books WHERE lastOpenedAt IS NOT NULL AND finishedAt IS NULL
       ORDER BY lastOpenedAt DESC LIMIT 12`
    ),
  insert(b: Pick<Book, 'title' | 'file'> & Partial<Book>) {
    const id = b.id ?? uid();
    db.runSync(
      `INSERT INTO books (id, title, author, file, kind, pages, status, sizeBytes, addedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      b.title,
      b.author ?? null,
      b.file,
      b.kind ?? 'book',
      b.pages ?? 0,
      b.status ?? 'processing',
      b.sizeBytes ?? null,
      Date.now()
    );
    notify('books');
    return id;
  },
  update(id: string, patch: Partial<Book>) {
    const keys = Object.keys(patch) as (keyof Book)[];
    if (!keys.length) return;
    db.runSync(
      `UPDATE books SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`,
      ...keys.map((k) => (patch[k] ?? null) as string | number | null),
      id
    );
    notify('books');
  },
  saveLocation(id: string, loc: Location, progress: number) {
    db.runSync(
      'UPDATE books SET location = ?, progress = ?, lastOpenedAt = ? WHERE id = ?',
      JSON.stringify(loc),
      Math.max(0, Math.min(1, progress)),
      Date.now(),
      id
    );
    notify('books');
  },
  location(b: Book): Location | null {
    try {
      return b.location ? (JSON.parse(b.location) as Location) : null;
    } catch {
      return null;
    }
  },
  remove(id: string) {
    db.runSync('DELETE FROM books WHERE id = ?', id);
    notify('books');
    notify('highlights');
    notify('bookmarks');
  },
};
