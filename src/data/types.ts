import type { DocKind } from '@/features/reflow';

export type BookStatus = 'processing' | 'ready' | 'error';
export type ReadMode = 'reflow' | 'original';
export type Location = { mode: ReadMode; node: number; page: number };

export type Book = {
  id: string;
  title: string;
  author: string | null;
  file: string;
  kind: DocKind;
  kindConfirmed: number;
  pages: number;
  progress: number;
  location: string | null;
  status: BookStatus;
  error: string | null;
  reflowVersion: number;
  cover: string | null;
  sizeBytes: number | null;
  addedAt: number;
  lastOpenedAt: number | null;
  finishedAt: number | null;
};

export type HighlightColor = 'amber' | 'sage' | 'rose' | 'sky';
export type Highlight = {
  id: string;
  bookId: string;
  node: number;
  start: number;
  end: number;
  page: number | null;
  text: string;
  color: HighlightColor;
  note: string | null;
  later: number;
  createdAt: number;
  updatedAt: number;
};
export type Bookmark = {
  id: string;
  bookId: string;
  node: number | null;
  page: number | null;
  label: string | null;
  createdAt: number;
};
export type Word = {
  id: string;
  word: string;
  definition: string | null;
  context: string | null;
  bookId: string | null;
  learned: number;
  createdAt: number;
};
export type Session = {
  id: string;
  bookId: string;
  startedAt: number;
  endedAt: number;
  progressFrom: number;
  progressTo: number;
};
