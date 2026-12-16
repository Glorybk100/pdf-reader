import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Bar, IconButton, toast } from '@/components/ui';
import { bookmarks, books, highlights, loadReflow, useQuery } from '@/data';
import { NoteCard } from '@/features/notes/NoteCard';
import { shareNotes } from '@/features/notes/exportNotes';
import { requestJump } from '@/features/reader/jump';
import { headings } from '@/features/reader/nav';
import type { ReflowResult } from '@/features/reflow';
import { colors, fonts, space, type } from '@/theme';

type Tab = 'contents' | 'notes' | 'bookmarks' | 'search';

/** Book contents: chapters (from the PDF outline or detected headings), highlights, bookmarks. */
export default function ContentsScreen() {
  const { id, tab: initialTab } = useLocalSearchParams<{ id: string; tab?: Tab }>();
  const book = useQuery(() => books.get(id), ['books'], [id]);
  const hls = useQuery(() => highlights.forBook(id), ['highlights'], [id]);
  const marks = useQuery(() => bookmarks.forBook(id), ['bookmarks'], [id]);
  const [doc, setDoc] = useState<ReflowResult | null>(null);
  const [tab, setTab] = useState<Tab>(initialTab ?? 'contents');
  useEffect(() => {
    loadReflow(id).then(setDoc);
  }, [id]);

  const loc = book ? books.location(book) : null;
  const chapters = useMemo(() => {
    if (!doc) return [];
    // Prefer the PDF's own outline (accurate titles); map each entry to a reflow node by page.
    if (doc.outline?.length)
      return doc.outline
        .filter((o) => o.page != null && o.depth <= 1)
        .map((o) => ({
          text: o.title,
          level: o.depth === 0 ? 1 : 2,
          page: o.page!,
          i: Math.max(
            0,
            doc.nodes.findIndex((n) => n.page >= o.page!)
          ),
        }));
    return headings(doc.nodes);
  }, [doc]);
  const current = loc
    ? [...chapters]
        .reverse()
        .find((c) => (loc.mode === 'reflow' ? c.i <= loc.node : c.page <= loc.page))
    : undefined;

  const jump = (j: { node?: number; page?: number }) => {
    requestJump(id, j);
    router.back();
  };
  if (!book) return null;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <IconButton name="close" label="Close" onPress={() => router.back()} />
        <Text style={styles.title} numberOfLines={1}>
          {book.title}
        </Text>
        <IconButton
          name="share"
          label="Export notes for this book"
          onPress={() => shareNotes(id).catch((e) => toast(String(e)))}
        />
      </View>
      <View style={{ paddingHorizontal: space.xxl, gap: 6 }}>
        <Bar pct={book.progress * 100} h={5} />
        <Text style={type.caption}>{Math.round(book.progress * 100)}% read</Text>
      </View>
      <View style={styles.tabs}>
        {(
          [
            ['contents', 'Contents'],
            ['notes', `Highlights ${hls.length}`],
            ['bookmarks', `Marks ${marks.length}`],
            ['search', 'Search'],
          ] as [Tab, string][]
        ).map(([t, label]) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tab, tab === t && styles.tabOn]}>
            <Text style={[styles.tabText, tab === t && { color: colors.ink }]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'contents' && (
        <FlatList
          data={chapters}
          keyExtractor={(c, k) => `${c.i}-${k}`}
          contentContainerStyle={{ paddingHorizontal: space.xxl, paddingBottom: 40 }}
          ListEmptyComponent={
            <Text style={styles.empty}>{doc ? 'No chapters found in this PDF.' : 'Loading…'}</Text>
          }
          renderItem={({ item: c }) => {
            const on = current === c;
            return (
              <Pressable
                onPress={() =>
                  jump(book.kind === 'paper' ? { page: c.page } : { node: c.i, page: c.page })
                }
                style={[styles.row, c.level === 2 && { paddingLeft: 18 }]}>
                {on && <View style={styles.dot} />}
                <Text
                  style={[
                    styles.chapter,
                    c.level === 2 && { fontSize: 15, fontFamily: fonts.book },
                    on && { color: colors.accent },
                  ]}
                  numberOfLines={2}>
                  {c.text}
                </Text>
                <Text style={type.caption}>{c.page}</Text>
              </Pressable>
            );
          }}
        />
      )}
      {tab === 'notes' && (
        <FlatList
          data={hls}
          keyExtractor={(h) => h.id}
          contentContainerStyle={{ padding: space.xxl, gap: 12, paddingTop: 4 }}
          ListEmptyComponent={
            <Text style={styles.empty}>Long-press any word while reading to highlight it.</Text>
          }
          renderItem={({ item: h }) => (
            <NoteCard
              h={h}
              onPress={() => jump({ node: h.node, page: h.page ?? undefined })}
              onLongPress={() => router.push({ pathname: '/note/[id]', params: { id: h.id } })}
            />
          )}
        />
      )}
      {tab === 'search' && (
        <SearchTab
          nodes={doc?.nodes ?? []}
          onJump={(i, page) => jump(book.kind === 'paper' ? { page } : { node: i, page })}
        />
      )}
      {tab === 'bookmarks' && (
        <FlatList
          data={marks}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ paddingHorizontal: space.xxl }}
          ListEmptyComponent={<Text style={styles.empty}>No bookmarks yet.</Text>}
          renderItem={({ item: m }) => (
            <Pressable
              style={styles.row}
              onPress={() => jump({ node: m.node ?? undefined, page: m.page ?? undefined })}
              onLongPress={() => bookmarks.remove(m.id)}>
              <Icon name="mark" color={colors.accent} />
              <Text style={[styles.chapter, { fontSize: 15 }]}>Page {m.page ?? '?'}</Text>
              <Text style={type.caption}>{new Date(m.createdAt).toLocaleDateString()}</Text>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

function SearchTab({
  nodes,
  onJump,
}: {
  nodes: ReflowResult['nodes'];
  onJump: (i: number, page: number) => void;
}) {
  const [q, setQ] = useState('');
  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return [];
    const out: { i: number; page: number; before: string; hit: string; after: string }[] = [];
    nodes.forEach((n, i) => {
      if (n.kind === 'figure' || out.length >= 200) return;
      const at = n.text.toLowerCase().indexOf(term);
      if (at < 0) return;
      out.push({
        i,
        page: n.page,
        before: (at > 50 ? '…' : '') + n.text.slice(Math.max(0, at - 50), at),
        hit: n.text.slice(at, at + term.length),
        after: n.text.slice(at + term.length, at + term.length + 70) + '…',
      });
    });
    return out;
  }, [q, nodes]);
  return (
    <FlatList
      data={results}
      keyExtractor={(r) => String(r.i)}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingHorizontal: space.xxl, paddingBottom: 40 }}
      ListHeaderComponent={
        <TextInput
          autoFocus
          value={q}
          onChangeText={setQ}
          placeholder="Search this book"
          placeholderTextColor={colors.muted}
          style={styles.search}
          returnKeyType="search"
        />
      }
      ListEmptyComponent={
        <Text style={styles.empty}>
          {q.trim().length < 2 ? 'Type at least two letters.' : 'No matches.'}
        </Text>
      }
      renderItem={({ item: r }) => (
        <Pressable
          style={[styles.row, { alignItems: 'flex-start' }]}
          onPress={() => onJump(r.i, r.page)}>
          <Text
            style={{
              flex: 1,
              fontFamily: fonts.book,
              fontSize: 15,
              lineHeight: 22,
              color: colors.ink,
            }}>
            {r.before}
            <Text style={{ backgroundColor: colors.highlight.amber }}>{r.hit}</Text>
            {r.after}
          </Text>
          <Text style={type.caption}>p. {r.page}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  search: {
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
    fontFamily: fonts.ui,
    fontSize: 15,
    color: colors.ink,
    borderWidth: 1,
    borderColor: colors.line,
    marginBottom: 8,
  },
  safe: { flex: 1, backgroundColor: colors.paper },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 8 },
  title: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.display,
    fontSize: 18,
    color: colors.ink,
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: space.xxl,
    marginVertical: space.lg,
    backgroundColor: colors.soft,
    borderRadius: 999,
    padding: 3,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 999 },
  tabOn: { backgroundColor: colors.card },
  tabText: { fontFamily: fonts.uiHeavy, fontSize: 12, color: colors.muted },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  chapter: { flex: 1, fontFamily: fonts.display, fontSize: 17, color: colors.ink },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent, marginLeft: -12 },
  empty: {
    fontFamily: fonts.ui,
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 40,
  },
});
