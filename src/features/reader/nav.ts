import type { ReflowNode } from '@/features/reflow';

import { minutesFor, wordCount } from './segments';

/** Index of the chapter (level-1 heading, else level-2) that contains node i. */
export function chapterStart(nodes: ReflowNode[], i: number) {
  for (let k = Math.min(i, nodes.length - 1); k >= 0; k--) {
    const n = nodes[k];
    if (n.kind === 'heading' && n.level === 1) return k;
  }
  return -1;
}

export function nextChapter(nodes: ReflowNode[], i: number) {
  for (let k = i + 1; k < nodes.length; k++) {
    const n = nodes[k];
    if (n.kind === 'heading' && n.level === 1) return k;
  }
  return nodes.length;
}

export function minutesLeftInChapter(nodes: ReflowNode[], i: number) {
  const end = nextChapter(nodes, i);
  let w = 0;
  for (let k = i; k < end; k++) {
    const n = nodes[k];
    if (n.kind !== 'figure') w += wordCount(n.text);
  }
  return minutesFor(w);
}

/** First node on or after a PDF page (for switching Original -> Reflow). */
export function nodeForPage(nodes: ReflowNode[], page: number) {
  const i = nodes.findIndex((n) => n.page >= page);
  return i < 0 ? Math.max(0, nodes.length - 1) : i;
}

export function headings(nodes: ReflowNode[]) {
  return nodes.flatMap((n, i) =>
    n.kind === 'heading' ? [{ i, text: n.text, level: n.level, page: n.page }] : []
  );
}
