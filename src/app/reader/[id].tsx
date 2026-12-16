import * as Clipboard from 'expo-clipboard';
import * as Speech from 'expo-speech';
import { useKeepAwake } from 'expo-keep-awake';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { IconButton, Slider, toast } from '@/components/ui';
import {
  bookmarks,
  books,
  highlights,
  loadReflow,
  sessions,
  setSetting,
  useQuery,
  useSettings,
  type HighlightColor,
  type Location,
  type ReadMode,
  type Settings,
} from '@/data';
import { DictionarySheet } from '@/features/dictionary/DictionarySheet';
import { OriginalPageView, type OriginalPageViewHandle } from '@/features/pdf';
import { ComfortSheet } from '@/features/reader/ComfortSheet';
import { takeJump } from '@/features/reader/jump';
import { chapterStart, minutesLeftInChapter, nodeForPage } from '@/features/reader/nav';
import { Paragraph, type TextStyleOpts } from '@/features/reader/Paragraph';
import { Reward, type RewardKind } from '@/features/reader/Reward';
import { cleanWord, type Range } from '@/features/reader/segments';
import type { ReflowResult } from '@/features/reflow';
import { colors, fonts, readerTheme, readingFont } from '@/theme';

const HL: Record<HighlightColor, string> = colors.highlight;
const SWATCH: Record<HighlightColor, string> = {
  amber: '#E5AA5C',
  sage: '#97BC9C',
  rose: '#DE9EA0',
  sky: '#8FB0D9',
};

type Sel = { node: number; anchor: number; start: number; end: number };

export default function ReaderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const book = useQuery(() => books.get(id), ['books'], [id]);
  const settings = useSettings();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  useKeepAwakeIf(settings.keepAwake);

  const [doc, setDoc] = useState<ReflowResult | null>(null);
  const initialLoc = useRef<Location | null>(null);
  if (book && !initialLoc.current) {
    const saved: Location = books.location(book) ?? {
      mode: book.kind === 'paper' ? 'original' : 'reflow',
      node: 0,
      page: 1,
    };
    const j = takeJump(id); // opened from Notes/Contents at a specific place
    initialLoc.current = j
      ? { ...saved, node: j.node ?? saved.node, page: j.page ?? saved.page }
      : saved;
  }
  const [mode, setMode] = useState<ReadMode>(initialLoc.current?.mode ?? 'reflow');
  const effectiveMode: ReadMode = book?.kind === 'paper' ? 'original' : mode;
  const [node, setNode] = useState(initialLoc.current?.node ?? 0);
  const [page, setPage] = useState(initialLoc.current?.page ?? 1);
  const [bars, setBars] = useState(true);
  const barsAnim = useState(() => new Animated.Value(1))[0];
  const [sel, setSel] = useState<Sel | null>(null);
  const [activeHl, setActiveHl] = useState<string | null>(null);
  const [comfort, setComfort] = useState(false);
  const [define, setDefine] = useState<{ word: string; context: string } | null>(null);
  const [reward, setReward] = useState<RewardKind | null>(null);
  // v2: read aloud with the phone's built-in voice (offline, free)
  const [speaking, setSpeaking] = useState(false);
  const speakingRef = useRef(false);
  const stopSpeaking = () => {
    speakingRef.current = false;
    setSpeaking(false);
    Speech.stop();
  };
  const speakFrom = (i: number) => {
    const n = nodesRef.current[i];
    if (!n) return stopSpeaking();
    speakingRef.current = true;
    setSpeaking(true);
    if (n.kind === 'figure') return speakFrom(i + 1);
    list.current?.scrollToIndex({ index: i, animated: true, viewPosition: 0.2 });
    Speech.speak(n.text.slice(0, 3900), {
      language: 'en',
      rate: 0.95,
      onDone: () => {
        if (speakingRef.current) speakFrom(i + 1);
      },
      onStopped: () => setSpeaking(false),
      onError: () => stopSpeaking(),
    });
  };
  useEffect(() => () => void Speech.stop(), []);
  const list = useRef<FlatList>(null);
  const original = useRef<OriginalPageViewHandle>(null);
  const scrollY = useRef(0);
  const session = useRef({ start: Date.now(), from: book?.progress ?? 0 });
  const lastChapter = useRef<number | null>(null);
  const prevNode = useRef(initialLoc.current?.node ?? 0);

  const hls = useQuery(() => highlights.forBook(id), ['highlights'], [id]);
  const marks = useQuery(() => bookmarks.forBook(id), ['bookmarks'], [id]);
  const rangesByNode = useMemo(() => {
    const m = new Map<number, Range[]>();
    for (const h of hls) {
      const arr = m.get(h.node) ?? [];
      arr.push({
        start: h.start,
        end: h.end,
        color: HL[h.color] ?? HL.amber,
        id: h.id,
        note: !!h.note,
      });
      m.set(h.node, arr);
    }
    return m;
  }, [hls]);

  // One-time tip
  useEffect(() => {
    if (settings.hintSeen || book?.kind !== 'book') return;
    const t = setTimeout(() => {
      toast({
        text: 'Tip: long-press a word to highlight or define it. Tap another word to extend.',
        ms: 7000,
      });
      setSetting('hintSeen', true);
    }, 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load cached reflow
  useEffect(() => {
    loadReflow(id).then(setDoc);
  }, [id]);
  const nodes = useMemo(() => doc?.nodes ?? [], [doc]);
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const total = nodes.length;

  // Bars fade
  useEffect(() => {
    Animated.timing(barsAnim, {
      toValue: bars ? 1 : 0,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [bars, barsAnim]);

  // Save position + reading session on leave
  const save = useCallback(
    (n: number, p: number, m: ReadMode) => {
      const progress =
        m === 'original' || !total ? p / Math.max(1, book?.pages ?? 1) : n / Math.max(1, total - 1);
      books.saveLocation(id, { mode: m, node: n, page: p }, progress);
    },
    [id, total, book?.pages]
  );
  const latest = useRef({ node, page, mode: effectiveMode });
  latest.current = { node, page, mode: effectiveMode };
  useEffect(() => {
    books.update(id, { lastOpenedAt: Date.now() });
    return () => {
      const l = latest.current;
      save(l.node, l.page, l.mode);
      const b = books.get(id);
      if (b) sessions.record(id, session.current.start, session.current.from, b.progress);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Going to the background ends a reading session (and saves the spot), coming back starts a new one.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') {
        session.current = { start: Date.now(), from: books.get(id)?.progress ?? 0 };
        return;
      }
      const l = latest.current;
      save(l.node, l.page, l.mode);
      const b = books.get(id);
      if (b) sessions.record(id, session.current.start, session.current.from, b.progress);
      session.current = { start: Date.now(), from: b?.progress ?? 0 };
    });
    return () => sub.remove();
  }, [id, save]);

  // Jumps requested by Contents / Notes
  useFocusEffect(
    useCallback(() => {
      if (effectiveMode === 'reflow' && !nodes.length) return; // wait until the text is loaded
      const j = takeJump(id);
      if (!j) return;
      if (j.node != null && effectiveMode === 'reflow') scrollToNode(j.node);
      else if (j.page != null) {
        if (effectiveMode === 'original') original.current?.goto(j.page);
        else scrollToNode(nodeForPage(nodes, j.page));
      } else if (j.node != null) original.current?.goto(nodes[j.node]?.page ?? 1);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, effectiveMode, nodes])
  );

  const scrollToNode = (i: number) => {
    if (!total) return;
    const idx = Math.max(0, Math.min(total - 1, i));
    list.current?.scrollToIndex({ index: idx, animated: false, viewPosition: 0 });
    setNode(idx);
  };

  // Track the top visible paragraph
  const onViewable = useRef(
    ({ viewableItems }: { viewableItems: { index?: number | null; isViewable: boolean }[] }) => {
      const first = viewableItems.find((v) => v.isViewable);
      if (!first || first.index == null) return;
      onNode.current(
        first.index,
        viewableItems.some((v) => v.index === totalRef.current - 1)
      );
    }
  ).current;
  const totalRef = useRef(total);
  totalRef.current = total;
  const onNode = useRef((_i: number, _atEnd: boolean) => {});
  onNode.current = (i, atEnd) => {
    setNode(i);
    const n = nodes[i];
    if (n) setPage(n.page);
    // Little rewards: finishing a chapter / the book
    const ch = chapterStart(nodes, i);
    const natural = i - prevNode.current >= 0 && i - prevNode.current <= 4; // not a slider jump
    prevNode.current = i;
    if (
      natural &&
      lastChapter.current != null &&
      ch > lastChapter.current &&
      Date.now() - session.current.start > 60_000
    )
      setReward('chapter');
    if (lastChapter.current == null || ch > lastChapter.current) lastChapter.current = ch;
    if (atEnd && book && !book.finishedAt && total > 20) {
      books.update(id, { finishedAt: Date.now(), progress: 1 });
      setReward('book');
    }
  };
  // Persist every few seconds while reading
  useEffect(() => {
    const t = setTimeout(() => save(node, page, effectiveMode), 1500);
    return () => clearTimeout(t);
  }, [node, page, effectiveMode, save]);

  // ---- selection & taps ----
  // Handlers are stable (so memoised paragraphs don't re-render) and read live state from a ref.
  const live = useRef({ sel, activeHl, tapToTurn: settings.tapToTurn, width: 0 });
  const { width } = useWindowDimensions();
  live.current = { sel, activeHl, tapToTurn: settings.tapToTurn, width };
  const turn = useCallback(
    (dir: 1 | -1) => {
      const y = Math.max(0, scrollY.current + dir * (height - insets.top - insets.bottom - 80));
      list.current?.scrollToOffset({ offset: y, animated: true });
      setBars(false);
    },
    [height, insets.top, insets.bottom]
  );
  const onBackground = useCallback(
    (e?: GestureResponderEvent) => {
      const l = live.current;
      if (l.sel || l.activeHl) {
        setSel(null);
        setActiveHl(null);
        return;
      }
      const x = e?.nativeEvent?.pageX;
      if (l.tapToTurn && x != null) {
        if (x < l.width * 0.22) return turn(-1);
        if (x > l.width * 0.78) return turn(1);
      }
      setBars((b) => !b);
    },
    [turn]
  );
  const onWordLongPress = useCallback((n: number, start: number, end: number) => {
    setActiveHl(null);
    setSel({ node: n, anchor: start, start, end });
    setBars(false);
  }, []);
  const onWordPress = useCallback(
    (n: number, start: number, end: number, hid: string | undefined, e: GestureResponderEvent) => {
      const s = live.current.sel;
      if (s && s.node === n) {
        // Extend the selection from the anchor word to the tapped word
        setSel(
          start >= s.anchor
            ? { ...s, start: s.anchor, end }
            : { ...s, start, end: Math.max(s.end, s.anchor + 1) }
        );
      } else if (s) setSel(null);
      else if (hid) setActiveHl(hid);
      else onBackground(e);
    },
    [onBackground]
  );
  const selText =
    sel && nodes[sel.node] && nodes[sel.node].kind !== 'figure'
      ? (nodes[sel.node] as { text: string }).text.slice(sel.start, sel.end)
      : '';

  const addHighlight = (color: HighlightColor, extra: { note?: boolean; later?: boolean } = {}) => {
    if (!sel || !selText) return;
    const hid = highlights.add({
      bookId: id,
      node: sel.node,
      start: sel.start,
      end: sel.end,
      text: selText,
      page: nodes[sel.node]?.page,
      color,
      later: extra.later,
    });
    setSel(null);
    if (extra.note) router.push({ pathname: '/note/[id]', params: { id: hid } });
    else if (extra.later) toast('Saved for later');
  };

  if (!book) return <View style={styles.fill} />;
  const chapterMins = total ? minutesLeftInChapter(nodes, node) : 0;
  const pct =
    effectiveMode === 'reflow' && total
      ? node / Math.max(1, total - 1)
      : page / Math.max(1, book.pages);
  const marked = marks.some((m) =>
    effectiveMode === 'reflow' ? m.node != null && Math.abs(m.node - node) <= 1 : m.page === page
  );
  const th = readerTheme(settings.theme);
  const paraOpts = paraOptsFor(settings, th);
  const active = activeHl ? hls.find((h) => h.id === activeHl) : null;

  return (
    <View style={[styles.fill, { backgroundColor: th.bg }]}>
      <StatusBar style={th.dark ? 'light' : 'dark'} />
      {effectiveMode === 'original' ? (
        <View style={[styles.fill, { paddingTop: insets.top }]}>
          <OriginalPageView
            ref={original}
            uri={book.file}
            dark={th.dark}
            crop={settings.cropMargins}
            bg={th.bg}
            startPage={initialLoc.current?.mode === 'original' ? initialLoc.current.page : page}
            onPage={(p) => setPage(p)}
            onTap={() => setBars((b) => !b)}
          />
        </View>
      ) : !doc ? (
        <View style={[styles.fill, styles.center]}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <FlatList
          ref={list}
          data={nodes}
          keyExtractor={(_, i) => String(i)}
          initialNumToRender={12}
          windowSize={9}
          maxToRenderPerBatch={8}
          initialScrollIndex={
            Math.min(initialLoc.current?.node ?? 0, Math.max(0, total - 1)) || undefined
          }
          onScrollToIndexFailed={(info) => {
            list.current?.scrollToOffset({
              offset: info.averageItemLength * info.index,
              animated: false,
            });
            setTimeout(
              () => list.current?.scrollToIndex({ index: info.index, animated: false }),
              80
            );
          }}
          onScroll={(e) => (scrollY.current = e.nativeEvent.contentOffset.y)}
          scrollEventThrottle={64}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 10 }}
          contentContainerStyle={{
            paddingHorizontal: settings.margin,
            paddingTop: insets.top + 84,
            paddingBottom: insets.bottom + 160,
          }}
          ListHeaderComponent={
            <Text style={[styles.bookTitle, { color: th.ink }]} onPress={() => onBackground()}>
              {book.title}
            </Text>
          }
          renderItem={({ item, index }) => (
            <Paragraph
              node={item}
              index={index}
              ranges={rangesByNode.get(index) ?? EMPTY}
              sel={sel && sel.node === index ? sel : null}
              opts={paraOpts}
              onWordLongPress={onWordLongPress}
              onWordPress={onWordPress}
              onBackgroundPress={onBackground}
            />
          )}
        />
      )}

      {/* Top bar */}
      <Animated.View
        pointerEvents={bars ? 'auto' : 'none'}
        style={[styles.top, { top: insets.top + 12, opacity: barsAnim, backgroundColor: th.bar }]}>
        <IconButton name="back" label="Back" color={th.ink} onPress={() => router.back()} />
        <Text numberOfLines={1} style={[styles.topTitle, { color: th.ink }]}>
          {book.title}
        </Text>
        <View style={{ flexDirection: 'row' }}>
          <IconButton
            name="list"
            color={th.ink}
            label="Contents"
            onPress={() => router.push({ pathname: '/contents/[id]', params: { id } })}
          />
          <IconButton
            name="mark"
            label="Bookmark page"
            color={marked ? th.accent : th.ink}
            filled={marked}
            onPress={() => {
              const on = bookmarks.toggle(
                id,
                effectiveMode === 'reflow' ? { node, page } : { page }
              );
              toast(on ? 'Bookmarked' : 'Bookmark removed');
            }}
          />
        </View>
      </Animated.View>

      {/* Bottom bar */}
      <Animated.View
        pointerEvents={bars ? 'auto' : 'none'}
        style={[
          styles.bottom,
          { bottom: insets.bottom + 12, opacity: barsAnim, backgroundColor: th.bar },
        ]}>
        <View style={styles.bottomInfo}>
          <Text style={[styles.info, { color: th.muted }]}>
            Page {page} of {book.pages}
          </Text>
          <Text style={[styles.info, { color: th.muted }]}>
            {effectiveMode === 'reflow' && total
              ? `${chapterMins} min left in chapter`
              : `${Math.round(pct * 100)}%`}
          </Text>
        </View>
        <Slider
          value={Math.round(pct * 1000)}
          min={0}
          max={1000}
          onChange={(v) => {
            if (effectiveMode === 'reflow') scrollToNode(Math.round((v / 1000) * (total - 1)));
            else original.current?.goto(Math.max(1, Math.round((v / 1000) * book.pages)));
          }}
        />
        <View style={styles.bottomBtns}>
          {book.kind === 'book' && (
            <IconButton
              name={effectiveMode === 'reflow' ? 'page' : 'reflow'}
              label={effectiveMode === 'reflow' ? 'Show original page' : 'Reflow text'}
              color={th.ink}
              onPress={() => switchMode(effectiveMode === 'reflow' ? 'original' : 'reflow')}
            />
          )}
          <IconButton
            name="aa"
            label="Text and comfort"
            color={th.ink}
            onPress={() => setComfort(true)}
          />
          {effectiveMode === 'reflow' && (
            <IconButton
              name="speak"
              label={speaking ? 'Stop reading aloud' : 'Read aloud'}
              color={speaking ? th.accent : th.ink}
              onPress={() => (speaking ? stopSpeaking() : speakFrom(node))}
            />
          )}
          <IconButton
            name="note"
            label="Highlights and notes"
            color={th.ink}
            onPress={() =>
              router.push({ pathname: '/contents/[id]', params: { id, tab: 'notes' } })
            }
          />
        </View>
      </Animated.View>

      {/* Selection popup */}
      {sel && (
        <View style={[styles.popup, { bottom: insets.bottom + 24 }]}>
          <Text numberOfLines={1} style={styles.popupText}>
            “{selText}”
          </Text>
          <View style={styles.popupRow}>
            {(Object.keys(SWATCH) as HighlightColor[]).map((c) => (
              <Pressable
                key={c}
                accessibilityLabel={`Highlight ${c}`}
                onPress={() => addHighlight(c)}
                style={[styles.swatch, { backgroundColor: SWATCH[c] }]}
              />
            ))}
            <View style={styles.popupDivider} />
            <IconButton
              name="pen"
              label="Add note"
              color={colors.paper}
              size={20}
              onPress={() => addHighlight('amber', { note: true })}
            />
            <IconButton
              name="mark"
              label="Save for later"
              color={colors.paper}
              size={20}
              onPress={() => addHighlight('amber', { later: true })}
            />
            <IconButton
              name="copy"
              label="Copy"
              color={colors.paper}
              size={20}
              onPress={() => {
                Clipboard.setStringAsync(selText);
                setSel(null);
                toast('Copied');
              }}
            />
            <IconButton
              name="search"
              label="Define"
              color={colors.paper}
              size={20}
              onPress={() => {
                const w = cleanWord(selText.split(/\s+/)[0] ?? '');
                const ctx = (nodes[sel.node] as { text?: string })?.text ?? '';
                setSel(null);
                if (w)
                  setDefine({
                    word: w,
                    context: ctx.slice(Math.max(0, sel.start - 80), sel.end + 80),
                  });
              }}
            />
          </View>
        </View>
      )}

      {/* Tapped an existing highlight */}
      {active && !sel && (
        <View style={[styles.popup, { bottom: insets.bottom + 24 }]}>
          {!!active.note && (
            <Text numberOfLines={3} style={styles.popupText}>
              {active.note}
            </Text>
          )}
          <View style={styles.popupRow}>
            {(Object.keys(SWATCH) as HighlightColor[]).map((c) => (
              <Pressable
                key={c}
                accessibilityLabel={`Change to ${c}`}
                onPress={() => highlights.update(active.id, { color: c })}
                style={[
                  styles.swatch,
                  { backgroundColor: SWATCH[c] },
                  active.color === c && styles.swatchOn,
                ]}
              />
            ))}
            <View style={styles.popupDivider} />
            <IconButton
              name="pen"
              label="Edit note"
              color={colors.paper}
              size={20}
              onPress={() => router.push({ pathname: '/note/[id]', params: { id: active.id } })}
            />
            <IconButton
              name="mark"
              label={active.later ? 'Remove from saved' : 'Save for later'}
              color={active.later ? '#E8A07D' : colors.paper}
              size={20}
              onPress={() => highlights.update(active.id, { later: active.later ? 0 : 1 })}
            />
            <IconButton
              name="trash"
              label="Delete highlight"
              color={colors.paper}
              size={20}
              onPress={() => {
                highlights.remove(active.id);
                setActiveHl(null);
                toast('Highlight removed');
              }}
            />
          </View>
        </View>
      )}

      <ComfortSheet
        visible={comfort}
        onClose={() => setComfort(false)}
        mode={effectiveMode}
        canReflow={book.kind === 'book'}
        onMode={(m) => switchMode(m)}
        settings={settings}
        onChange={setSetting}
      />
      <DictionarySheet
        word={define?.word ?? null}
        context={define?.context}
        bookId={id}
        onClose={() => setDefine(null)}
      />
      {reward && <Reward kind={reward} title={book.title} onDone={() => setReward(null)} />}
      {doc?.meta.scanned && effectiveMode === 'reflow' && (
        <View style={[styles.popup, { bottom: insets.bottom + 140 }]}>
          <Text style={styles.popupText}>This PDF is a scan, so there is no text to reflow.</Text>
        </View>
      )}
    </View>
  );

  function switchMode(m: ReadMode) {
    if (m === effectiveMode) return;
    if (m === 'original') {
      setPage(nodes[node]?.page ?? page);
      initialLoc.current = { mode: 'original', node, page: nodes[node]?.page ?? page };
    } else {
      const n = nodeForPage(nodes, page);
      setNode(n);
      initialLoc.current = { mode: 'reflow', node: n, page };
    }
    setMode(m);
  }
}

const EMPTY: Range[] = [];

// Cached so memoised paragraphs only re-render when a reading setting actually changes.
let lastOpts: { key: string; value: TextStyleOpts } | null = null;
function paraOptsFor(s: Settings, th: ReturnType<typeof readerTheme>): TextStyleOpts {
  const key = [s.fontSize, s.lineHeight, s.justify, th.name, s.readingFont].join('|');
  if (lastOpts?.key !== key)
    lastOpts = {
      key,
      value: {
        fontSize: s.fontSize,
        lineHeight: s.lineHeight,
        justify: s.justify,
        ink: th.ink,
        muted: th.muted,
        line: th.line,
        family: readingFont(s.readingFont),
      },
    };
  return lastOpts.value;
}

function useKeepAwakeIf(on: boolean) {
  // expo-keep-awake hook can't be conditional, so tag it and ignore when off.
  useKeepAwake(on ? 'reader' : undefined, { suppressDeactivateWarnings: true });
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.paper },
  center: { alignItems: 'center', justifyContent: 'center' },
  bookTitle: { fontFamily: fonts.display, fontSize: 26, color: colors.ink, marginBottom: 20 },
  top: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(251,248,242,0.96)',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2,
    shadowColor: colors.ink,
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  topTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.display,
    fontSize: 16,
    color: colors.ink,
  },
  bottom: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: 'rgba(251,248,242,0.97)',
    borderRadius: 26,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 4,
    gap: 2,
    shadowColor: colors.ink,
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  bottomInfo: { flexDirection: 'row', justifyContent: 'space-between' },
  info: { fontFamily: fonts.uiBold, fontSize: 12, color: colors.muted },
  bottomBtns: { flexDirection: 'row', justifyContent: 'space-around' },
  popup: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    backgroundColor: colors.ink,
    borderRadius: 18,
    padding: 8,
    gap: 4,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  popupText: {
    color: colors.paper,
    fontFamily: fonts.bookItalic,
    fontSize: 14,
    paddingHorizontal: 8,
    paddingTop: 4,
  },
  popupRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  swatch: { width: 24, height: 24, borderRadius: 12 },
  swatchOn: { borderWidth: 2, borderColor: colors.card },
  popupDivider: { width: 1, height: 22, backgroundColor: '#5A514A', marginHorizontal: 2 },
});
