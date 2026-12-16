import * as SQLite from 'expo-sqlite';

export type Sense = { pos: string; def: string; ex: string | null; synonyms: string[] };
export type Entry = {
  word: string;
  phonetic?: string;
  audio?: string;
  senses: Sense[];
  source: 'offline' | 'online';
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
function dict() {
  if (!dbPromise) {
    dbPromise = (async () => {
      await SQLite.importDatabaseFromAssetAsync('wordnet.db', {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        assetId: require('../../../assets/dict/wordnet.db'),
      });
      return SQLite.openDatabaseAsync('wordnet.db');
    })();
    dbPromise.catch(() => (dbPromise = null));
  }
  return dbPromise;
}

/** Base forms to try: "wolves" -> wolf, "running" -> run, "studied" -> study. */
export function candidates(word: string): string[] {
  const w = word.toLowerCase();
  const out = [w];
  const add = (s: string) => s.length > 1 && !out.includes(s) && out.push(s);
  const rules: [RegExp, string][] = [
    [/ies$/, 'y'],
    [/ves$/, 'f'],
    [/ves$/, 'fe'],
    [/es$/, ''],
    [/s$/, ''],
    [/ied$/, 'y'],
    [/ed$/, ''],
    [/ed$/, 'e'],
    [/(.)\1ed$/, '$1'],
    [/ying$/, 'ie'],
    [/ing$/, ''],
    [/ing$/, 'e'],
    [/(.)\1ing$/, '$1'],
    [/ier$/, 'y'],
    [/iest$/, 'y'],
    [/er$/, ''],
    [/est$/, ''],
    [/er$/, 'e'],
    [/est$/, 'e'],
    [/ly$/, ''],
    [/ily$/, 'y'],
  ];
  for (const [re, rep] of rules) if (re.test(w)) add(w.replace(re, rep));
  return out;
}

export async function lookupOffline(word: string): Promise<Entry | null> {
  const db = await dict();
  for (const c of candidates(word)) {
    const rows = await db.getAllAsync<{
      pos: string;
      def: string;
      ex: string | null;
      words: string;
    }>(
      `SELECT s.pos, s.def, s.ex, s.words FROM lemmas l JOIN synsets s ON s.id = l.synset WHERE l.lemma = ? LIMIT 12`,
      c
    );
    if (rows.length)
      return {
        word: c,
        source: 'offline',
        senses: rows.map((r) => ({
          pos: r.pos,
          def: r.def,
          ex: r.ex,
          synonyms: r.words.split(', ').filter((x) => x.toLowerCase() !== c),
        })),
      };
  }
  return null;
}

/** Free online fallback (dictionaryapi.dev, no key). Adds pronunciation + audio when available. */
export async function lookupOnline(word: string): Promise<Entry | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 6000);
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`,
      { signal: ctrl.signal }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      word: string;
      phonetic?: string;
      phonetics?: { text?: string; audio?: string }[];
      meanings: {
        partOfSpeech: string;
        synonyms?: string[];
        definitions: { definition: string; example?: string; synonyms?: string[] }[];
      }[];
    }[];
    const e = data[0];
    if (!e) return null;
    return {
      word: e.word,
      source: 'online',
      phonetic: e.phonetic ?? e.phonetics?.find((p) => p.text)?.text,
      audio: e.phonetics?.find((p) => p.audio)?.audio || undefined,
      senses: e.meanings.flatMap((m) =>
        m.definitions.slice(0, 3).map((d) => ({
          pos: m.partOfSpeech,
          def: d.definition,
          ex: d.example ?? null,
          synonyms: [...(d.synonyms ?? []), ...(m.synonyms ?? [])].slice(0, 5),
        }))
      ),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/** Offline first; online only adds pronunciation or fills a miss (if allowed in settings). */
export async function lookup(word: string, allowOnline: boolean): Promise<Entry | null> {
  const off = await lookupOffline(word).catch(() => null);
  if (!allowOnline) return off;
  if (off) {
    // Fetch pronunciation in the background-ish: short timeout, ignore failures.
    const on = await lookupOnline(off.word);
    return on ? { ...off, phonetic: on.phonetic, audio: on.audio } : off;
  }
  return lookupOnline(word);
}
