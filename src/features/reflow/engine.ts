import type { PageText, ReflowNode, ReflowResult, TextLine } from './types';

/** Bump when the algorithm changes so cached reflows are rebuilt. */
export const REFLOW_VERSION = 1;

const TERMINAL = /[.!?…:;"”’)\]]$/;
const PAGE_NUMBER = /^(page\s*)?([0-9]{1,4}|[ivxlcdm]{1,7})$/i;
const CHAPTER = /^(chapter|part|book|section|prologue|epilogue|preface|introduction|contents)\b/i;

const round = (n: number, step = 0.5) => Math.round(n / step) * step;

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))];
}

/** Font size that carries most of the text, weighted by characters. */
export function bodyFontSize(pages: PageText[]): number {
  const weight = new Map<number, number>();
  for (const p of pages)
    for (const l of p.lines) {
      const k = round(l.fontSize);
      weight.set(k, (weight.get(k) ?? 0) + l.text.length);
    }
  let best = 0;
  let bestW = -1;
  for (const [k, w] of weight) if (w > bestW) [best, bestW] = [k, w];
  return best || 11;
}

const normalizeRepeat = (t: string) =>
  t
    .toLowerCase()
    .replace(/[0-9]+/g, '#')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Removes running headers, footers and page numbers: short lines near the top or
 * bottom edge that repeat across pages, plus lone numbers in the margins.
 */
export function stripFurniture(pages: PageText[]): { pages: PageText[]; removed: number } {
  const edge = (p: PageText, l: TextLine) => l.y < p.height * 0.09 || l.y + l.h > p.height * 0.91;
  const counts = new Map<string, number>();
  for (const p of pages) {
    const seen = new Set<string>();
    for (const l of p.lines)
      if (edge(p, l) && l.text.length < 90) {
        const k = normalizeRepeat(l.text);
        if (!seen.has(k)) {
          seen.add(k);
          counts.set(k, (counts.get(k) ?? 0) + 1);
        }
      }
  }
  const threshold = Math.max(3, Math.ceil(pages.length * 0.15));
  let removed = 0;
  const out = pages.map((p) => ({
    ...p,
    lines: p.lines.filter((l) => {
      if (!edge(p, l)) return true;
      const t = l.text.trim();
      const drop =
        t.length === 0 ||
        PAGE_NUMBER.test(t) ||
        (t.length < 90 && (counts.get(normalizeRepeat(t)) ?? 0) >= threshold);
      if (drop) removed++;
      return !drop;
    }),
  }));
  return { pages: out, removed };
}

/** Joins two lines of the same paragraph, repairing words hyphenated across the break. */
export function joinLines(prev: string, next: string): string {
  const a = prev.replace(/\s+$/, '');
  const b = next.replace(/^\s+/, '');
  if (!a) return b;
  if (!b) return a;
  if (/[A-Za-zÀ-ÿ]-$/.test(a) && /^[a-zà-ÿ]/.test(b)) return a.slice(0, -1) + b;
  if (/[­]$/.test(a)) return a.slice(0, -1) + b; // soft hyphen
  return `${a} ${b}`;
}

function isHeading(
  l: TextLine,
  body: number,
  pageWidth: number,
  fullWidth = pageWidth * 0.7
): 0 | 1 | 2 {
  const t = l.text.trim();
  if (!t || t.length > 120) return 0;
  // A short, whole-line bold label at body size ("Part One", "The Pond") reads as a subheading.
  if (
    l.bold &&
    t.length < 70 &&
    l.w < fullWidth * 0.75 &&
    !/[.,;:]$/.test(t) &&
    /[A-Za-z]/.test(t)
  ) {
    return CHAPTER.test(t) ? 1 : 2;
  }
  if (l.fontSize >= body * 1.45) return 1;
  if (l.fontSize >= body * 1.18) return 2;
  if (CHAPTER.test(t) && t.length < 60) return 1;
  const centered = Math.abs(l.x + l.w / 2 - pageWidth / 2) < pageWidth * 0.06;
  const caps = t.length >= 3 && t.length < 60 && t === t.toUpperCase() && /[A-Z]/.test(t);
  if (caps && centered) return 2;
  return 0;
}

type Open = { text: string; page: number; lastLine: TextLine };

/** Turns positioned PDF text into headings, paragraphs and figure placeholders. */
export function reflow(input: PageText[]): ReflowResult {
  const textPages = input.filter((p) => p.lines.some((l) => l.text.trim()));
  const scanned = input.length > 0 && textPages.length / input.length < 0.5;
  const { pages, removed } = stripFurniture(input);
  const body = bodyFontSize(pages);
  const nodes: ReflowNode[] = [];
  let open: Open | null = null;

  const close = () => {
    if (open && open.text.trim())
      nodes.push({ kind: 'paragraph', text: open.text.trim(), page: open.page });
    open = null;
  };

  for (const page of pages) {
    const lines = [...page.lines]
      .filter((l) => l.text.trim())
      .sort((a, b) => a.y - b.y || a.x - b.x);

    if (lines.length === 0) {
      if (page.images > 0) {
        close();
        nodes.push({
          kind: 'figure',
          page: page.page,
          label: scanned ? `Scanned page ${page.page}` : `Image on page ${page.page}`,
        });
      }
      continue;
    }

    const bodyLines = lines.filter((l) => Math.abs(l.fontSize - body) < body * 0.15);
    const left =
      percentile(
        bodyLines.map((l) => l.x),
        0.2
      ) || lines[0].x;
    const fullWidth =
      percentile(
        bodyLines.map((l) => l.w),
        0.9
      ) || page.width * 0.7;
    const gaps: number[] = [];
    for (let i = 1; i < bodyLines.length; i++) {
      const d = bodyLines[i].y - bodyLines[i - 1].y;
      if (d > 0 && d < body * 3) gaps.push(d);
    }
    const lineGap = median(gaps) || body * 1.3;

    let prev: TextLine | null = null;
    for (const line of lines) {
      const level = isHeading(line, body, page.width, fullWidth);
      if (level) {
        close();
        const last = nodes[nodes.length - 1];
        // Multi-line headings: merge with the heading right above on the same page.
        if (
          last?.kind === 'heading' &&
          last.page === page.page &&
          prev &&
          line.y - prev.y < line.fontSize * 2.2 &&
          isHeading(prev, body, page.width, fullWidth)
        ) {
          last.text = joinLines(last.text, line.text);
        } else {
          nodes.push({ kind: 'heading', text: line.text.trim(), page: page.page, level });
        }
        prev = line;
        continue;
      }

      const current = open as Open | null;
      if (!current) {
        open = { text: line.text, page: page.page, lastLine: line };
        prev = line;
        continue;
      }

      const samePage = prev !== null;
      const dy = samePage ? line.y - (prev as TextLine).y : 0;
      const indent = line.x - left;
      const prevText = current.text.trimEnd();
      const prevShort = current.lastLine.w < fullWidth * 0.82;
      const breakHere =
        (samePage && dy > lineGap * 1.6) ||
        (indent > body * 0.8 && indent < page.width * 0.3) ||
        (TERMINAL.test(prevText) && prevShort) ||
        (!samePage && TERMINAL.test(prevText) && !/^[a-z]/.test(line.text.trim()));

      if (breakHere) {
        close();
        open = { text: line.text, page: page.page, lastLine: line };
      } else {
        current.text = joinLines(current.text, line.text);
        current.lastLine = line;
      }
      prev = line;
    }

    if (page.images > 0) {
      // Image position is unknown, so the placeholder sits after the page's text.
      // A paragraph that continues onto the next page stays open around it.
      const keepOpen = open !== null && !TERMINAL.test((open as Open).text.trimEnd());
      if (!keepOpen) close();
      nodes.push({ kind: 'figure', page: page.page, label: `Figure on page ${page.page}` });
    }
  }
  close();

  return {
    version: REFLOW_VERSION,
    nodes,
    meta: { pages: input.length, bodyFontSize: body, scanned, removedLines: removed },
  };
}
