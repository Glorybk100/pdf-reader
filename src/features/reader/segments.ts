/** Splits paragraph text into word/space tokens with char offsets, and paints highlight ranges. */
export type Token = { text: string; start: number; end: number; word: boolean };
export type Range = { start: number; end: number; color: string; id?: string; note?: boolean };
export type Painted = Token & { color?: string; hid?: string; note?: boolean; selected?: boolean };

export function tokenize(text: string): Token[] {
  const out: Token[] = [];
  const re = /\S+|\s+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)))
    out.push({ text: m[0], start: m.index, end: m.index + m[0].length, word: /\S/.test(m[0]) });
  return out;
}

/**
 * Highlights and selection are word-granular in the UI, so we colour whole tokens.
 * A space is coloured only when both neighbours share the range, so ranges look continuous.
 */
export function paint(
  tokens: Token[],
  ranges: Range[],
  sel?: { start: number; end: number } | null
): Painted[] {
  const inRange = (t: Token, r: { start: number; end: number }) =>
    t.start < r.end && t.end > r.start;
  return tokens.map((t, i) => {
    const p: Painted = { ...t };
    const probe = t.word
      ? t
      : tokens[i - 1] && tokens[i + 1]
        ? { start: tokens[i - 1].start, end: tokens[i + 1].end }
        : null;
    if (!probe) return p;
    const covers = (r: { start: number; end: number }) =>
      t.word ? inRange(t, r) : inRange(tokens[i - 1], r) && inRange(tokens[i + 1], r);
    const h = ranges.find(covers);
    if (h) Object.assign(p, { color: h.color, hid: h.id, note: h.note });
    if (sel && covers(sel)) p.selected = true;
    return p;
  });
}

/** Word under a token index, without surrounding punctuation (for the dictionary). */
export function cleanWord(w: string) {
  return w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').replace(/['’]s$/i, '');
}

/** Minutes left for `words` at ~230 wpm. */
export const minutesFor = (words: number) => Math.max(1, Math.round(words / 230));
export const wordCount = (s: string) => (s.match(/\S+/g) ?? []).length;
