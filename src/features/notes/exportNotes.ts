import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { bookmarks, books, highlights, type Highlight } from '@/data';

/** Markdown export of highlights + notes (+ bookmarks), grouped by book. */
export function notesMarkdown(bookId?: string): string {
  const list = (bookId ? highlights.forBook(bookId) : highlights.all()) as (Highlight & {
    title?: string;
  })[];
  const byBook = new Map<string, Highlight[]>();
  for (const h of list) byBook.set(h.bookId, [...(byBook.get(h.bookId) ?? []), h]);
  const out: string[] = [];
  for (const [id, hs] of byBook) {
    const b = books.get(id);
    out.push(`# ${b?.title ?? 'Untitled'}${b?.author ? ` (${b.author})` : ''}`, '');
    for (const h of [...hs].sort((a, c) => a.node - c.node || a.start - c.start)) {
      out.push(`> ${h.text}`);
      out.push(`> — p. ${h.page ?? '?'}${h.later ? ' · read later' : ''}`);
      if (h.note) out.push('', h.note);
      out.push('');
    }
    const bm = bookmarks.forBook(id);
    if (bm.length) out.push('Bookmarks: ' + bm.map((m) => `p. ${m.page ?? '?'}`).join(', '), '');
  }
  return out.join('\n').trim() + '\n';
}

export async function shareNotes(bookId?: string) {
  const md = notesMarkdown(bookId);
  const f = new File(Paths.cache, `reading-notes-${new Date().toISOString().slice(0, 10)}.md`);
  if (f.exists) f.delete();
  f.create();
  f.write(md);
  if (await Sharing.isAvailableAsync())
    await Sharing.shareAsync(f.uri, { mimeType: 'text/markdown', dialogTitle: 'Export notes' });
  return md;
}
