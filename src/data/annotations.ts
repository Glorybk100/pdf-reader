import { db, notify, uid } from './db';
import type { Bookmark, Highlight, HighlightColor, Word } from './types';

export const highlights = {
  forBook: (bookId: string) =>
    db.getAllSync<Highlight>(
      'SELECT * FROM highlights WHERE bookId = ? ORDER BY node, start',
      bookId
    ),
  all: () =>
    db.getAllSync<Highlight & { title: string }>(
      `SELECT h.*, b.title FROM highlights h JOIN books b ON b.id = h.bookId ORDER BY h.updatedAt DESC`
    ),
  later: () =>
    db.getAllSync<Highlight & { title: string }>(
      `SELECT h.*, b.title FROM highlights h JOIN books b ON b.id = h.bookId
       WHERE h.later = 1 ORDER BY h.updatedAt DESC`
    ),
  get: (id: string) => db.getFirstSync<Highlight>('SELECT * FROM highlights WHERE id = ?', id),
  add(h: {
    bookId: string;
    node: number;
    start: number;
    end: number;
    text: string;
    page?: number | null;
    color?: HighlightColor;
    note?: string | null;
    later?: boolean;
  }) {
    const id = uid();
    const now = Date.now();
    db.runSync(
      `INSERT INTO highlights (id, bookId, node, start, end, page, text, color, note, later, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      h.bookId,
      h.node,
      h.start,
      h.end,
      h.page ?? null,
      h.text,
      h.color ?? 'amber',
      h.note ?? null,
      h.later ? 1 : 0,
      now,
      now
    );
    notify('highlights');
    return id;
  },
  update(id: string, patch: Partial<Pick<Highlight, 'color' | 'note' | 'later'>>) {
    const keys = Object.keys(patch) as (keyof typeof patch)[];
    if (!keys.length) return;
    db.runSync(
      `UPDATE highlights SET ${keys.map((k) => `${k} = ?`).join(', ')}, updatedAt = ? WHERE id = ?`,
      ...keys.map((k) => (patch[k] ?? null) as string | number | null),
      Date.now(),
      id
    );
    notify('highlights');
  },
  remove(id: string) {
    db.runSync('DELETE FROM highlights WHERE id = ?', id);
    notify('highlights');
  },
};

export const bookmarks = {
  forBook: (bookId: string) =>
    db.getAllSync<Bookmark>(
      'SELECT * FROM bookmarks WHERE bookId = ? ORDER BY COALESCE(node, page)',
      bookId
    ),
  toggle(bookId: string, at: { node?: number | null; page?: number | null }, label?: string) {
    const col = at.node != null ? 'node' : 'page';
    const val = at.node ?? at.page ?? 0;
    const existing = db.getFirstSync<Bookmark>(
      `SELECT * FROM bookmarks WHERE bookId = ? AND ${col} = ?`,
      bookId,
      val
    );
    if (existing) db.runSync('DELETE FROM bookmarks WHERE id = ?', existing.id);
    else
      db.runSync(
        'INSERT INTO bookmarks (id, bookId, node, page, label, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
        uid(),
        bookId,
        at.node ?? null,
        at.page ?? null,
        label ?? null,
        Date.now()
      );
    notify('bookmarks');
    return !existing;
  },
  remove(id: string) {
    db.runSync('DELETE FROM bookmarks WHERE id = ?', id);
    notify('bookmarks');
  },
};

export const words = {
  all: () => db.getAllSync<Word>('SELECT * FROM words ORDER BY createdAt DESC'),
  has: (word: string) =>
    !!db.getFirstSync('SELECT id FROM words WHERE lower(word) = lower(?)', word),
  add(w: {
    word: string;
    definition?: string | null;
    context?: string | null;
    bookId?: string | null;
  }) {
    if (words.has(w.word)) return;
    db.runSync(
      'INSERT INTO words (id, word, definition, context, bookId, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
      uid(),
      w.word,
      w.definition ?? null,
      w.context ?? null,
      w.bookId ?? null,
      Date.now()
    );
    notify('words');
  },
  setLearned(id: string, learned: boolean) {
    db.runSync('UPDATE words SET learned = ? WHERE id = ?', learned ? 1 : 0, id);
    notify('words');
  },
  remove(id: string) {
    db.runSync('DELETE FROM words WHERE id = ?', id);
    notify('words');
  },
};
