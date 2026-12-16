# PDF reader app: v1 build checklist

Stack: React Native + Expo (TypeScript), Android first. Reflow comes first and is non-negotiable.
Designs: https://claude.ai/artifact/Wb7nNCy1M2WSGWNxGNXD4J (page "App screens")

## 0. Setup

- [x] Create the repo and an Expo app (TypeScript, Expo Router, dev build rather than Expo Go, because we need native modules)
- [ ] Android Studio, SDK and USB debugging on the phone; first dev build running on the device
- [x] ESLint, Prettier and strict TypeScript; a folder layout (`app/`, `features/`, `modules/`, `lib/`)
- [x] Design tokens: Oat & Terracotta colours, Fraunces / Source Serif 4 / Nunito Sans via expo-font

## 1. Spike: PDF text engine (do this before anything else)

- [ ] Gather 3 to 5 of Glory's real book PDFs, including messy ones
- [x] Compare options: an existing package (for example expo-pdf-text-extract) or our own Expo module around MuPDF or PDFium
- [x] Requirement: text **with positions and font sizes** per line or span, not just plain text
- [x] ~~Pick one and write a local Expo module~~ Chose pdf.js in a WebView instead (no native code, works offline); revisit MuPDF only if speed is a problem on the phone (Kotlin) that returns `{page, blocks[{lines[{text, x, y, w, h, fontSize}]}]}`

## 2. Reflow engine (pure TypeScript, unit tested)

- [x] Rebuild lines → paragraphs (from indents, gaps and line endings)
- [x] Remove running headers, footers and page numbers (text repeated across pages)
- [x] Join hyphenated words across lines and pages
- [x] Detect chapter headings (bigger font, centred, "Chapter")
- [x] Turn images and tables into "Figure" placeholders that link to the original page
- [ ] Snapshot tests against Glory's sample books
- [x] Cache the reflowed output per book so books open instantly

## 3. Reflow reader screen

- [x] Virtualised scroll of paragraphs (FlashList), Source Serif 4
- [x] Text size, line spacing, margins and brightness (Reading comfort sheet)
- [x] Keep the position (paragraph index, mapped to the original page) (paragraph index + offset) and map it to the original page
- [x] One-tap switch between Reflow and Original page, staying at the same spot
- [x] Keep the screen awake while reading

## 4. Original page view

- [ ] Page rendering (react-native-pdf or the same native module), fit width, auto margin crop
- [x] Page slider, page numbers, contents (PDF outline)

## 5. Library and import

- [x] Import through the Android file picker (Drive included) and "Open with" intent (untested on device)
- [x] Copy files into app storage; generate covers from page 1
- [x] Book vs paper auto-detect (Abstract, References, DOI/arXiv, page count, columns) with a "Change" toast
- [x] Local database (expo-sqlite, plain SQL instead of Drizzle): books, positions, highlights, notes, tags, words
- [x] Library screen: shelf, grid, Books/Papers/Finished filters, search
- [x] Empty state with the sleeping cat

## 6. Highlights, notes and bookmarks

- [x] Text selection in reflow → popup (4 colours, note, bookmark, copy, define)
- [x] Note editor with "Read later" (reminder toggle not done) ("Read later") and a reminder toggle
- [x] Notes screen with filters; jump back to the exact spot
- [x] Export notes to Markdown

## 7. Dictionary

- [x] Bundle an offline dictionary (WordNet → SQLite)
- [x] Long-press a word → dictionary sheet; save to the word list

## 8. Home and the look

- [x] Home: the rainy nook cat scene (react-native-svg + Reanimated), Continue reading, Also reading, Saved for later, today's minutes
- [ ] Transitions: cover → page shared element (Reanimated), springy sheets
- [x] Rewards: highlight sweep, chapter-finished sparkles, streak flame
- [ ] Animated icons (bookmark fill, menu ↔ close, tick draw)
- [ ] Respect "Animations off" and the system's reduce-motion setting

## 9. Ship it to the phone

- [ ] Release APK through EAS Build (free tier) or a local Gradle build; install on the phone
- [ ] Back up and restore the library to a file

## Later (v2)

- [x] More fonts and themes, reading stats, word list review, more Home scenes
- [ ] Better reflow for papers
- [ ] iOS build
- [ ] Optional sync backend in C# (ASP.NET Core)

## Overnight build notes (13 Dec)

Done beyond v1: reader themes (Oat, Sage, Chai, Lamplight with night pages), reading fonts (Literata, Lora, Atkinson), reading stats, word list review, all 8 Home scenes with a picker, read aloud, search in book.
Not done: margin crop, page-1 cover images (typographic covers instead), shared-element transitions, animated icons, backup/restore, reminder toggle, cross-paragraph highlights.
