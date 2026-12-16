import { fonts } from './tokens';

/**
 * v2: reading surface themes + fonts. These recolour the reader (where you spend your time);
 * the rest of the app keeps the Oat palette for now.
 */
export type ReaderTheme = {
  name: string;
  bg: string;
  ink: string;
  muted: string;
  bar: string; // floating bars
  accent: string;
  line: string;
  dark: boolean;
};

export const READER_THEMES: Record<string, ReaderTheme> = {
  oat: {
    name: 'Oat',
    bg: '#F5EFE4',
    ink: '#2E2925',
    muted: '#6B625A',
    bar: 'rgba(251,248,242,0.96)',
    accent: '#A9552F',
    line: '#E2D6C5',
    dark: false,
  },
  sage: {
    name: 'Sage',
    bg: '#F1F1EA',
    ink: '#243029',
    muted: '#5D6A60',
    bar: 'rgba(250,250,245,0.96)',
    accent: '#4F6E54',
    line: '#D9DED3',
    dark: false,
  },
  chai: {
    name: 'Chai',
    bg: '#F4EBE3',
    ink: '#3A2A26',
    muted: '#75615A',
    bar: 'rgba(251,246,241,0.96)',
    accent: '#94601C',
    line: '#E5D5C8',
    dark: false,
  },
  lamplight: {
    name: 'Lamplight',
    bg: '#1A1815',
    ink: '#EEE5D5',
    muted: '#AA9E8B',
    bar: 'rgba(37,34,30,0.97)',
    accent: '#E5AA5C',
    line: '#363027',
    dark: true,
  },
};

export const READING_FONTS: Record<string, { name: string; family: string }> = {
  sourceSerif: { name: 'Source Serif', family: fonts.book },
  literata: { name: 'Literata', family: 'Literata_400Regular' },
  lora: { name: 'Lora', family: 'Lora_400Regular' },
  atkinson: { name: 'Atkinson', family: 'AtkinsonHyperlegible_400Regular' },
};

export const readerTheme = (id: string) => READER_THEMES[id] ?? READER_THEMES.oat;
export const readingFont = (id: string) => (READING_FONTS[id] ?? READING_FONTS.sourceSerif).family;
