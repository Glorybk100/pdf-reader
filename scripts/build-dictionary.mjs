// Builds assets/dict/wordnet.db (offline dictionary) from the wordnet-db package.
// Run: npm run build:dict   (needs Node 22+ for node:sqlite). WordNet 3.0 license: see wordnet-db.
import { readFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';

const require = createRequire(import.meta.url);
const dir = require.resolve('wordnet-db/package.json').replace(/package\.json$/, 'dict/');
const out = 'assets/dict/wordnet.db';
mkdirSync('assets/dict', { recursive: true });
if (existsSync(out)) rmSync(out);
const db = new DatabaseSync(out);
db.exec(`CREATE TABLE synsets (id INTEGER PRIMARY KEY, pos TEXT NOT NULL, def TEXT NOT NULL, ex TEXT, words TEXT NOT NULL);
CREATE TABLE lemmas (lemma TEXT NOT NULL, synset INTEGER NOT NULL);`);
const insS = db.prepare('INSERT INTO synsets (id, pos, def, ex, words) VALUES (?, ?, ?, ?, ?)');
const insL = db.prepare('INSERT INTO lemmas (lemma, synset) VALUES (?, ?)');
let sid = 0;
const POS = { noun: 'noun', verb: 'verb', adj: 'adjective', adv: 'adverb' };
let n = 0;
db.exec('BEGIN');
for (const [file, pos] of Object.entries(POS)) {
  for (const line of readFileSync(dir + 'data.' + file, 'utf8').split('\n')) {
    if (!line || line.startsWith(' ')) continue;
    const bar = line.indexOf(' | ');
    if (bar < 0) continue;
    const head = line.slice(0, bar).split(' ');
    const gloss = line.slice(bar + 3).trim();
    const count = parseInt(head[3], 16);
    const words = [];
    for (let i = 0; i < count; i++) words.push(head[4 + i * 2].replace(/\(.*\)$/, '').replace(/_/g, ' '));
    const parts = gloss.split(/;\s*/);
    const def = parts.filter((p) => !p.startsWith('"')).join('; ').trim();
    const ex = parts.filter((p) => p.startsWith('"')).map((p) => p.replace(/^"|"$/g, '')).slice(0, 2).join(' | ') || null;
    insS.run(++sid, pos, def, ex, words.join(', '));
    for (const w of new Set(words.map((x) => x.toLowerCase()))) {
      insL.run(w, sid);
      n++;
    }
  }
}
db.exec('COMMIT');
db.exec('CREATE INDEX lemmas_lemma ON lemmas(lemma); VACUUM;');
db.close();
console.log(`wordnet.db: ${n} lemmas`);
