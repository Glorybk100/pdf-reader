import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Chip, IconButton, toast } from '@/components/ui';
import { db, highlights, useQuery, type Bookmark } from '@/data';
import { openBook } from '@/features/library/importer';
import { NoteCard } from '@/features/notes/NoteCard';
import { shareNotes } from '@/features/notes/exportNotes';
import { requestJump } from '@/features/reader/jump';
import { colors, fonts, space, type } from '@/theme';

type F = 'all' | 'later' | 'highlights' | 'notes' | 'bookmarks';

export default function NotesScreen() {
  const all = useQuery(highlights.all, ['highlights']);
  const marks = useQuery(
    () =>
      db.getAllSync<Bookmark & { title: string }>(
        'SELECT m.*, b.title FROM bookmarks m JOIN books b ON b.id = m.bookId ORDER BY m.createdAt DESC'
      ),
    ['bookmarks']
  );
  const [f, setF] = useState<F>(all.some((h) => h.later) ? 'later' : 'all');
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return all.filter((h) => {
      if (s && !`${h.text} ${h.note ?? ''} ${h.title}`.toLowerCase().includes(s)) return false;
      if (f === 'later') return !!h.later;
      if (f === 'notes') return !!h.note;
      if (f === 'highlights') return !h.note;
      return true;
    });
  }, [all, f, q]);

  const go = (bookId: string, j: { node?: number; page?: number }) => {
    requestJump(bookId, j);
    openBook({ id: bookId, status: 'ready' });
  };
  const counts = {
    all: all.length,
    later: all.filter((h) => h.later).length,
    notes: all.filter((h) => h.note).length,
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={f === 'bookmarks' ? [] : shown}
        keyExtractor={(h) => h.id}
        contentContainerStyle={{
          padding: space.xxl,
          paddingTop: space.xxl,
          gap: 12,
          paddingBottom: 160,
        }}
        ListHeaderComponent={
          <View style={{ gap: space.lg, marginBottom: 4 }}>
            <View style={styles.header}>
              <Text style={type.title}>Notes</Text>
              <IconButton
                name="search"
                label="Search notes"
                onPress={() => setSearching((s) => !s)}
              />
            </View>
            {searching && (
              <TextInput
                autoFocus
                value={q}
                onChangeText={setQ}
                placeholder="Search highlights and notes"
                placeholderTextColor={colors.muted}
                style={styles.search}
              />
            )}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}>
              <Chip label={`All ${counts.all}`} on={f === 'all'} onPress={() => setF('all')} />
              <Chip
                label={`Read later ${counts.later}`}
                on={f === 'later'}
                onPress={() => setF('later')}
              />
              <Chip label="Highlights" on={f === 'highlights'} onPress={() => setF('highlights')} />
              <Chip
                label={`Notes ${counts.notes}`}
                on={f === 'notes'}
                onPress={() => setF('notes')}
              />
              <Chip
                label={`Bookmarks ${marks.length}`}
                on={f === 'bookmarks'}
                onPress={() => setF('bookmarks')}
              />
            </ScrollView>
            {f === 'bookmarks' &&
              (marks.length ? (
                marks.map((m) => (
                  <Pressable
                    key={m.id}
                    style={styles.mark}
                    onPress={() =>
                      go(m.bookId, { node: m.node ?? undefined, page: m.page ?? undefined })
                    }>
                    <Icon name="mark" color={colors.accent} />
                    <View style={{ flex: 1 }}>
                      <Text style={[type.body, { fontFamily: fonts.uiBold }]}>{m.title}</Text>
                      <Text style={type.caption}>Page {m.page ?? '?'}</Text>
                    </View>
                  </Pressable>
                ))
              ) : (
                <Text style={styles.empty}>
                  Tap the bookmark at the top of the reader to keep your place.
                </Text>
              ))}
          </View>
        }
        ListEmptyComponent={
          f === 'bookmarks' ? undefined : (
            <Text style={styles.empty}>
              {f === 'later'
                ? 'Long-press text while reading and tap the bookmark to save it for later.'
                : 'Long-press any word while reading to start a highlight.'}
            </Text>
          )
        }
        renderItem={({ item: h }) => (
          <NoteCard
            h={h}
            title={h.title}
            onPress={() => go(h.bookId, { node: h.node, page: h.page ?? undefined })}
            onLongPress={() => router.push({ pathname: '/note/[id]', params: { id: h.id } })}
          />
        )}
      />
      {all.length > 0 && (
        <Pressable
          style={styles.fab}
          onPress={() => shareNotes().catch((e) => toast(String(e?.message ?? e)))}>
          <Icon name="share" size={18} color={colors.paper} />
          <Text style={styles.fabText}>Export notes</Text>
        </Pressable>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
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
  },
  empty: {
    fontFamily: fonts.ui,
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 32,
    paddingHorizontal: 24,
    lineHeight: 21,
  },
  mark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 96,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.ink,
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 18,
    elevation: 8,
  },
  fabText: { fontFamily: fonts.uiHeavy, fontSize: 14, color: colors.paper },
});
