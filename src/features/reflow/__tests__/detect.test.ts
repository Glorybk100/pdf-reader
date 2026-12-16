import { detectKind, guessTitle } from '../detect';
import type { PageText } from '../types';
import { page } from '../testFixtures';

const paperPage = (n: number, texts: string[]): PageText => ({
  page: n,
  width: 612,
  height: 792,
  images: 0,
  lines: texts.flatMap((t, i) => [
    { text: t, x: 50, y: 80 + i * 12, w: 250, h: 10, fontSize: 10 },
    { text: t, x: 320, y: 80 + i * 12, w: 250, h: 10, fontSize: 10 },
  ]),
});

describe('detectKind', () => {
  it('spots a two-column paper with an abstract and DOI', () => {
    const p1 = paperPage(1, [
      'Abstract',
      'We propose a method',
      'doi:10.1000/xyz',
      'Keywords: reading',
      'x',
      'y',
    ]);
    const p2 = paperPage(2, ['Results', 'a', 'b', 'c', 'd', 'e']);
    const last = paperPage(12, ['References', '[1] A. Author', '[2] B. Author', 'c', 'd', 'e']);
    expect(detectKind([p1, p2, last], 12).kind).toBe('paper');
  });

  it('treats a long chaptered PDF as a book', () => {
    const pages = [page(1, ['# Chapter One', '>It was a dark night.|']), page(2, ['>More text.|'])];
    expect(detectKind(pages, 240).kind).toBe('book');
  });

  it('defaults to book when unsure', () => {
    expect(detectKind([page(1, ['>Hello.|'])], 60).kind).toBe('book');
  });
});

describe('guessTitle', () => {
  it('uses the biggest text on the first page', () => {
    const p = page(1, ['# Walden', '>Body text here.|']);
    expect(guessTitle([p], 'file')).toBe('Walden');
  });
});
