import type { PageText, TextLine } from './types';

const W = 432;
const H = 648;
const LEFT = 54;
const GAP = 16;

/** Builds a page of body text. A line starting with '>' is indented (new paragraph). */
export function page(n: number, rows: string[], opts: Partial<PageText> = {}): PageText {
  const lines: TextLine[] = [];
  let y = 70;
  for (const row of rows) {
    if (row === '') {
      y += GAP;
      continue;
    }
    if (row.startsWith('#')) {
      lines.push({ text: row.slice(1).trim(), x: 140, y, w: 150, h: 20, fontSize: 18 });
      y += 34;
      continue;
    }
    const indent = row.startsWith('>');
    const text = indent ? row.slice(1) : row;
    const short = text.endsWith('|');
    const clean = short ? text.slice(0, -1) : text;
    lines.push({
      text: clean,
      x: LEFT + (indent ? 14 : 0),
      y,
      w: short ? 160 : 324 - (indent ? 14 : 0),
      h: 11,
      fontSize: 11,
    });
    y += GAP;
  }
  lines.push({ text: 'WALDEN', x: 190, y: 30, w: 50, h: 9, fontSize: 9 });
  lines.push({ text: String(n), x: 210, y: 610, w: 10, h: 9, fontSize: 9 });
  return { page: n, width: W, height: H, lines, images: 0, ...opts };
}
