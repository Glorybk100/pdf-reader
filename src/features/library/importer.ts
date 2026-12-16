import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';

import { toast } from '@/components/ui';
import {
  books,
  deleteBookFiles,
  forgetReflow,
  importPdf,
  saveCover,
  saveReflow,
  uid,
  type Book,
} from '@/data';
import { usePdfExtractor } from '@/features/pdf';
import { detectKind, guessTitle, reflow, REFLOW_VERSION, type DocKind } from '@/features/reflow';

/** Books being processed in this app session (anything else marked 'processing' was interrupted). */
const inFlight = new Set<string>();
let resumed = false;

const stripExt = (n: string) =>
  n
    .replace(/\.pdf$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim();

/** Import + processing pipeline: copy file -> extract text -> detect book/paper -> reflow -> cache. */
export function useImporter() {
  const { extract } = usePdfExtractor();

  async function process(
    id: string,
    fileUri: string,
    fallbackTitle: string,
    opts: { keepKind?: DocKind; keepTitle?: string } = {}
  ) {
    inFlight.add(id);
    try {
      const { pages, totalPages, outline, cover } = await extract(fileUri, (done, total) =>
        books.update(id, { progress: 0, error: `Reading pages ${done}/${total}` })
      );
      const det = detectKind(pages, totalPages);
      const kind = opts.keepKind ?? det.kind;
      const result = reflow(pages);
      // Cache reflow for both kinds: papers use it for search + highlights text, books for reading.
      saveReflow(id, { ...result, outline });
      forgetReflow(id);
      books.update(id, {
        title: opts.keepTitle ?? guessTitle(pages, fallbackTitle),
        kind,
        pages: totalPages,
        status: 'ready',
        error: result.meta.scanned ? 'scanned' : null,
        reflowVersion: REFLOW_VERSION,
        // Real cover art only when page 1 has an image; plain text title pages look better as our typographic covers.
        cover: cover && pages[0]?.images > 0 ? safeCover(id, cover) : null,
      });
      return { kind, det, scanned: result.meta.scanned };
    } catch (e) {
      books.update(id, { status: 'error', error: e instanceof Error ? e.message : String(e) });
      throw e;
    } finally {
      inFlight.delete(id);
    }
  }

  async function importFrom(uri: string, name: string) {
    const id = uid();
    const fallback = stripExt(name);
    const { uri: fileUri, size } = importPdf(uri, id);
    books.insert({ id, title: fallback, file: fileUri, sizeBytes: size, status: 'processing' });
    try {
      const r = await process(id, fileUri, fallback);
      announce(id, r.kind, r.scanned);
    } catch {
      toast({
        text: `Couldn't read “${fallback}”.`,
        action: { label: 'Remove', onPress: () => removeBook(id) },
      });
    }
    return id;
  }

  async function pickAndImport() {
    const res = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (res.canceled) return;
    for (const a of res.assets) await importFrom(a.uri, a.name ?? 'Untitled.pdf');
  }

  /** Re-run reflow after an engine upgrade (cached JSON is older than REFLOW_VERSION). */
  async function reprocess(b: Book) {
    const wasReady = b.status === 'ready';
    books.update(b.id, { status: 'processing' });
    await process(b.id, b.file, b.title, {
      keepKind: b.kindConfirmed ? b.kind : undefined,
      keepTitle: wasReady ? b.title : undefined,
    }).catch(() => {});
  }

  /** Once per launch: finish imports the app was killed during, and re-reflow after engine upgrades. */
  async function resumePending() {
    if (resumed) return;
    resumed = true;
    for (const b of books.all()) {
      if (inFlight.has(b.id)) continue;
      const stale = b.status === 'ready' && b.kind === 'book' && b.reflowVersion < REFLOW_VERSION;
      if (b.status === 'processing' || stale) await reprocess(b);
    }
  }

  return { pickAndImport, importFrom, reprocess, resumePending };
}

/** "Opened as a book · Change": shown once per file after import. */
function announce(id: string, kind: DocKind, scanned: boolean) {
  if (scanned) {
    toast({ text: 'This looks like a scanned PDF, so it opens as original pages.', ms: 6000 });
    books.update(id, { kind: 'paper', kindConfirmed: 1 });
    return;
  }
  toast({
    text:
      kind === 'book'
        ? 'Added as a book: opens in Reflow.'
        : 'Added as a paper: opens as original pages.',
    ms: 6000,
    action: {
      label: 'Change',
      onPress: () => setKind(id, kind === 'book' ? 'paper' : 'book'),
    },
  });
}

export function setKind(id: string, kind: DocKind) {
  books.update(id, { kind, kindConfirmed: 1 });
  toast(kind === 'book' ? 'Now opens in Reflow.' : 'Now opens as original pages.');
}

export function removeBook(id: string) {
  books.remove(id);
  deleteBookFiles(id);
  forgetReflow(id);
}

export function openBook(b: Pick<Book, 'id' | 'status'>) {
  if (b.status !== 'ready') {
    toast(
      b.status === 'processing' ? 'Still getting this one ready…' : 'This file could not be read.'
    );
    return;
  }
  router.push({ pathname: '/reader/[id]', params: { id: b.id } });
}

function safeCover(id: string, b64: string) {
  try {
    return saveCover(id, b64);
  } catch {
    return null;
  }
}
