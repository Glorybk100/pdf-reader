/**
 * Design tokens from the "Oat & Terracotta" palette and font pairing D.
 * Source of truth: the design canvas (Fonts & palettes, App screens pages).
 * v1 ships one theme; more themes (Sage, Chai, Lamplight) arrive in v2.
 */
export const colors = {
  paper: '#F5EFE4', // app background
  card: '#FBF8F2', // raised surfaces, sheets, nav bar
  ink: '#2E2925', // primary text
  muted: '#6B625A', // secondary text (passes 4.5:1 on paper)
  accent: '#A9552F', // terracotta: buttons, progress, active tab
  onAccent: '#FFFFFF',
  soft: '#EBDCC7', // tracks, chips, quiet fills
  line: '#E2D6C5', // dividers and borders
  shelf: '#8A5A3B',
  scrim: 'rgba(46,41,37,0.28)',
  highlight: {
    amber: 'rgba(229,170,92,0.45)',
    sage: 'rgba(151,188,156,0.5)',
    rose: 'rgba(222,158,160,0.5)',
    sky: 'rgba(143,176,217,0.5)',
  },
} as const;

/** Font family names as registered in useAppFonts(). */
export const fonts = {
  display: 'Fraunces_500Medium', // titles and headings
  displayRegular: 'Fraunces_400Regular',
  book: 'SourceSerif4_400Regular', // reading text
  bookItalic: 'SourceSerif4_400Regular_Italic',
  bookBold: 'SourceSerif4_600SemiBold',
  ui: 'NunitoSans_400Regular', // buttons, labels
  uiBold: 'NunitoSans_700Bold',
  uiHeavy: 'NunitoSans_800ExtraBold',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { sm: 6, md: 12, lg: 16, xl: 20, xxl: 24, sheet: 28, pill: 999 } as const;

export const type = {
  title: { fontFamily: fonts.display, fontSize: 28, color: colors.ink },
  heading: { fontFamily: fonts.display, fontSize: 19, color: colors.ink },
  eyebrow: {
    fontFamily: fonts.uiHeavy,
    fontSize: 11,
    letterSpacing: 1.1,
    textTransform: 'uppercase' as const,
    color: colors.muted,
  },
  body: { fontFamily: fonts.ui, fontSize: 15, color: colors.ink },
  caption: { fontFamily: fonts.ui, fontSize: 12, color: colors.muted },
  reading: { fontFamily: fonts.book, fontSize: 17, lineHeight: 27.5, color: colors.ink },
} as const;
