/**
 * Shapes shared by the PDF text bridge (src/features/pdf) and the reflow engine.
 * Coordinates are PDF points at scale 1, origin top-left.
 */
export type TextLine = {
  text: string;
  x: number;
  y: number; // top of the line
  w: number;
  h: number;
  fontSize: number;
  bold?: boolean;
};

export type PageText = {
  page: number; // 1-based
  width: number;
  height: number;
  lines: TextLine[];
  images: number; // image draws on the page (figures, scans)
};

export type ReflowNode =
  | { kind: 'heading'; text: string; page: number; level: 1 | 2 }
  | { kind: 'paragraph'; text: string; page: number }
  | { kind: 'figure'; page: number; label: string };

export type ReflowMeta = {
  pages: number;
  bodyFontSize: number;
  /** Most pages had no text layer: the PDF is a scan and needs OCR. */
  scanned: boolean;
  removedLines: number;
};

export type OutlineEntry = { title: string; page: number | null; depth: number };

export type ReflowResult = {
  version: number;
  nodes: ReflowNode[];
  meta: ReflowMeta;
  /** The PDF's own table of contents, when it has one. */
  outline?: OutlineEntry[];
};

export type DocKind = 'book' | 'paper';
