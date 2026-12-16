import { Directory, File, Paths } from 'expo-file-system';

import type { ReflowResult } from '@/features/reflow';

/** On-device layout:  documents/books/<id>.pdf  and  documents/reflow/<id>.json */
const booksDir = () => ensure(new Directory(Paths.document, 'books'));
const reflowDir = () => ensure(new Directory(Paths.document, 'reflow'));
const coverDir = () => ensure(new Directory(Paths.document, 'covers'));

function ensure(d: Directory) {
  if (!d.exists) d.create({ intermediates: true });
  return d;
}

/** Copies a picked/shared PDF into app storage so it survives the original being moved. */
export function importPdf(srcUri: string, id: string) {
  const dest = new File(booksDir(), `${id}.pdf`);
  if (dest.exists) dest.delete();
  new File(srcUri).copy(dest);
  return { uri: dest.uri, size: dest.size ?? null };
}

/** Saves the page-1 thumbnail and returns its uri. */
export function saveCover(id: string, base64Jpeg: string) {
  const f = new File(coverDir(), `${id}.jpg`);
  if (f.exists) f.delete();
  f.create();
  f.write(base64Jpeg, { encoding: 'base64' });
  return f.uri;
}

export function deleteBookFiles(id: string) {
  for (const f of [
    new File(booksDir(), `${id}.pdf`),
    new File(reflowDir(), `${id}.json`),
    new File(coverDir(), `${id}.jpg`),
  ]) {
    if (f.exists) f.delete();
  }
}

export function saveReflow(id: string, r: ReflowResult) {
  const f = new File(reflowDir(), `${id}.json`);
  if (f.exists) f.delete();
  f.create();
  f.write(JSON.stringify(r));
}

const cache = new Map<string, ReflowResult>();
export async function loadReflow(id: string): Promise<ReflowResult | null> {
  if (cache.has(id)) return cache.get(id)!;
  const f = new File(reflowDir(), `${id}.json`);
  if (!f.exists) return null;
  try {
    const r = JSON.parse(await f.text()) as ReflowResult;
    cache.set(id, r);
    return r;
  } catch {
    return null;
  }
}
export function forgetReflow(id: string) {
  cache.delete(id);
}
