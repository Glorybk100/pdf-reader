# Reader: a cozy PDF reader for Android

Personal reading app. Reflow-first for books, original pages for papers.
Stack: React Native + Expo SDK 58 (TypeScript, Expo Router), Android first.

- Designs: https://claude.ai/artifact/Wb7nNCy1M2WSGWNxGNXD4J (page "App screens")
- Build plan: `docs/build-checklist.md`

## Run it on your phone

Requires **Node 22+** (the dictionary build uses `node:sqlite`), JDK 17 and Android Studio (SDK + platform tools).

1. Install deps: `npm install`. Its postinstall step also generates two files that are not in git:
   - `src/features/pdf/generated/pdfjs.ts` (pdf.js inlined for the offline PDF engine)
   - `assets/dict/wordnet.db` (offline dictionary, about 21 MB, built from WordNet 3.0)
     If either is missing later, run `node scripts/build-pdfjs.mjs` or `npm run build:dict`.
2. Turn on **Developer options → USB debugging** on the phone, plug it in, and check `adb devices` lists it.
3. Build and install the dev client: `npm run android` (runs `expo run:android`, generates `android/` and installs the app).
4. After that, day to day: `npm run dev`, then open the app on the phone. JS changes hot-reload.

No cable? `npx eas-cli@latest build --profile development --platform android` builds in Expo's cloud (free tier) and gives you an APK link.

## Scripts

| Command           | What it does                                  |
| ----------------- | --------------------------------------------- |
| `npm run android` | Native build + install on the connected phone |
| `npm run dev`     | Start Metro for the dev client                |
| `npm run check`   | Typecheck, lint and tests                     |
| `npm run format`  | Prettier                                      |

## Layout

```
src/app/                 routes (Expo Router)
  (tabs)/                Home, Library, Notes, Settings
  reader/[id]            the reader (Reflow + Original, highlights, read aloud)
  contents/[id]          chapters, highlights, bookmarks, search in book
  note/[id]              note editor
  stats, words, import   reading stats, word list, "Open with Reader" landing
src/theme/               tokens (Oat & Terracotta), reader themes + reading fonts (v2)
src/components/          Icon, TabBar, ui kit (Sheet, Slider, Toast...), SleepingCat
src/data/                SQLite schema + repos (books, highlights, bookmarks, words, sessions, settings), file storage
src/features/pdf/        pdf.js inside a WebView: text extraction (hidden) + original page viewer
src/features/reflow/     reflow engine + book/paper detection (pure TS, unit tested)
src/features/reader/     paragraph rendering, selection, comfort sheet, rewards
src/features/library/    import pipeline (copy, extract, detect, reflow, cache)
src/features/dictionary/ offline WordNet lookup + optional online pronunciation
src/features/home/       animated scenes (SVG + CSS from the design canvas)
scripts/                 build-pdfjs, build-dictionary, extract-scenes (dev)
```

## How it works

1. **Import**: the file picker copies the PDF into app storage. A hidden WebView running pdf.js extracts every line with its position and font size.
2. **Detect**: `detectKind` scores abstract, DOI/arXiv, references, columns, page count, chapters and ISBN. A toast shows the guess once with **Change**; long-press a book in the Library to change it later.
3. **Reflow** (books): `reflow()` finds the body font size, drops running headers, footers and page numbers, detects headings, rebuilds paragraphs, repairs hyphenation, and adds figure placeholders. The result is cached as JSON, so books open instantly.
4. **Read**: paragraphs are virtualised. Long-press a word to select it, tap another word in the same paragraph to extend, then pick a colour, note, save for later, copy or define. Papers always open as original pages, rendered by pdf.js.

## Features

- **Library**: import PDFs (file picker, Google Drive through the picker, "Open with Reader"), shelf of books in progress, grid/list, filters, search, rename, mark finished, book/paper switch, real cover art when page 1 has an image.
- **Reflow reader** (books): virtualised paragraphs, text size, spacing, margins, justify, tap edges to turn, floating bars, page + "min left in chapter", slider, bookmarks, contents (PDF outline or detected chapters), search in book, read aloud.
- **Original pages** (papers, or any book): pdf.js rendering, pinch zoom, margin crop, night colours in Lamplight.
- **Highlights & notes**: 4 colours, notes, "Read later", copy, define; Notes tab with filters; Markdown export; backup/restore of all reading data.
- **Dictionary**: offline WordNet (207k words), optional online pronunciation, word list with review.
- **Look & motion**: Oat & Terracotta + Fraunces / Source Serif 4 / Nunito Sans; animated Home scene (8 to pick from); sleeping cat; chapter/book rewards; bookmark bounce.
- **v2 extras**: reader themes (Oat, Sage, Chai, Lamplight), reading fonts (Source Serif, Literata, Lora, Atkinson), reading stats with streaks and a daily goal.

## Status (overnight build, 13 Dec 2026)

Checked here: typecheck, lint, 21 unit tests and `expo export --platform android` (JS bundle) all pass. The pdf.js extraction + reflow pipeline was run end to end in headless Chrome on generated test PDFs (a 130-page novel in about 3 s, and a two-column paper correctly detected as a paper).

**Not tested yet (no Android device or SDK here):** the native build, anything on a real phone, real book PDFs, "Open with Reader" from other apps (`content://` URIs), the dictionary database loading from assets, and read aloud voices. Expect a round of fixes on first run.

Known limits: highlights stay within one paragraph; selection is word by word (long-press, then tap to extend); scanned PDFs (no text layer) open as original pages only (no OCR); bold isn't detected from pdf.js font names yet; the v2 themes recolour the reader only, not the rest of the app; React Compiler is off (`app.json`) because the reader uses refs heavily.

`android/` and `ios/` are generated (Continuous Native Generation). Do not edit them by hand; configure through `app.json` and config plugins.
