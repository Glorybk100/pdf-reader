import type { DocKind, PageText } from './types';

export type Detection = { kind: DocKind; confidence: number; reasons: string[] };

function twoColumnShare(p: PageText): number {
  if (p.lines.length < 10) return 0;
  const narrow = p.lines.filter((l) => l.w < p.width * 0.48);
  const right = narrow.filter((l) => l.x > p.width * 0.45);
  const leftCol = narrow.filter((l) => l.x < p.width * 0.3);
  if (right.length < 4 || leftCol.length < 4) return 0;
  return (right.length + leftCol.length) / p.lines.length;
}

/**
 * Guesses whether a PDF is a book (reflow) or a research paper (original pages).
 * Pure scoring over the first and last pages; cheap enough to run on import.
 */
export function detectKind(pages: PageText[], totalPages = pages.length): Detection {
  const head = pages
    .slice(0, 3)
    .flatMap((p) => p.lines.map((l) => l.text))
    .join('\n');
  const tail = pages
    .slice(-4)
    .flatMap((p) => p.lines.map((l) => l.text))
    .join('\n');
  let paper = 0;
  let book = 0;
  const reasons: string[] = [];
  const add = (who: 'paper' | 'book', n: number, why: string) => {
    if (who === 'paper') paper += n;
    else book += n;
    reasons.push(`${who} +${n}: ${why}`);
  };

  if (/\babstract\b/i.test(head)) add('paper', 2, 'abstract');
  if (/doi\.org|\bdoi:|arxiv/i.test(head)) add('paper', 2, 'DOI or arXiv');
  if (/\bkeywords?\b/i.test(head)) add('paper', 1, 'keywords');
  if (/\b(references|bibliography)\b/i.test(tail)) add('paper', 1, 'references at the end');
  if (totalPages <= 40) add('paper', 1, 'short');
  const cols = pages.slice(0, 6).filter((p) => twoColumnShare(p) > 0.5).length;
  if (cols >= 2) add('paper', 2, 'two columns');

  if (totalPages >= 80) add('book', 2, 'long');
  if (/\bchapter\b/i.test(head) || /\bcontents\b/i.test(head))
    add('book', 1, 'chapters or contents');
  if (/\b(isbn|copyright|all rights reserved|project gutenberg)\b/i.test(head))
    add('book', 2, 'front matter');

  const kind: DocKind = paper >= 3 && paper > book ? 'paper' : 'book';
  const confidence = Math.min(1, Math.abs(paper - book) / 5);
  return { kind, confidence, reasons };
}

/** Best-effort title from the largest text on page 1. */
export function guessTitle(pages: PageText[], fallback: string): string {
  const first = pages.find((p) => p.lines.length > 0);
  if (!first) return fallback;
  const top = first.lines.filter((l) => l.y < first.height * 0.6 && l.text.trim().length > 1);
  if (top.length === 0) return fallback;
  const max = Math.max(...top.map((l) => l.fontSize));
  const big = top.filter((l) => l.fontSize >= max * 0.95).map((l) => l.text.trim());
  const title = big.join(' ').replace(/\s+/g, ' ').trim();
  return title.length >= 2 && title.length <= 120 ? title : fallback;
}
