import { useMemo, useState } from 'react';
import {
  Animated,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/Icon';
import { SleepingCat } from '@/components/SleepingCat';
import { Button, Chip, Cover, IconButton, Sheet, coverColor, toast } from '@/components/ui';
import { books, useQuery, type Book } from '@/data';
import { openBook, removeBook, setKind, useImporter } from '@/features/library/importer';
import { colors, fonts, space, type } from '@/theme';

type Filter = 'all' | 'book' | 'paper' | 'finished' | 'new';
const FILTERS: [Filter, string][] = [
  ['all', 'All'],
  ['book', 'Books'],
  ['paper', 'Papers'],
  ['finished', 'Finished'],
  ['new', 'Want to read'],
];

export function statusLabel(b: Book) {
  if (b.status === 'processing') return b.error?.startsWith('Reading') ? b.error : 'Getting ready…';
  if (b.status === 'error') return "Couldn't read";
  if (b.finishedAt) return 'Finished';
  if (!b.lastOpenedAt) return 'New';
  return `${Math.round(b.progress * 100)}%`;
}

export default function LibraryScreen() {
  const all = useQuery(books.all, ['books']);
  const { pickAndImport, reprocess } = useImporter();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [grid, setGrid] = useState(true);
  const [menu, setMenu] = useState<Book | null>(null);
  const { width } = useWindowDimensions();

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((b) => {
      if (q && !`${b.title} ${b.author ?? ''}`.toLowerCase().includes(q)) return false;
      if (filter === 'book' || filter === 'paper') return b.kind === filter;
      if (filter === 'finished') return !!b.finishedAt;
      if (filter === 'new') return !b.lastOpenedAt;
      return true;
    });
  }, [all, filter, query]);
  const shelf = all
    .filter((b) => b.lastOpenedAt && !b.finishedAt && b.status === 'ready')
    .slice(0, 6);

  const add = () => pickAndImport().catch((e) => toast(String(e?.message ?? e)));

  if (!all.length) return <EmptyLibrary onAdd={add} />;

  const colW = (width - space.xxl * 2 - 14 * 2) / 3;
  const header = (
    <View style={{ gap: space.lg }}>
      <View style={styles.header}>
        <Text style={type.title} accessibilityRole="header">
          Library
        </Text>
        <View style={{ flexDirection: 'row' }}>
          <IconButton name="search" label="Search" onPress={() => setSearching((s) => !s)} />
          <IconButton
            name={grid ? 'list' : 'grid'}
            label="Change view"
            onPress={() => setGrid((g) => !g)}
          />
          <IconButton
            name="plus"
            label="Add PDFs"
            color={colors.onAccent}
            bg={colors.accent}
            onPress={add}
          />
        </View>
      </View>
      {searching && (
        <TextInput
          autoFocus
          value={query}
          onChangeText={setQuery}
          placeholder="Search titles and authors"
          placeholderTextColor={colors.muted}
          style={styles.search}
        />
      )}
      {shelf.length > 0 && !query && (
        <View style={{ gap: 10 }}>
          <Text style={type.eyebrow}>On your shelf · reading now</Text>
          <Shelf books={shelf} />
        </View>
      )}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}>
        {FILTERS.map(([f, label]) => (
          <Chip
            key={f}
            label={f === 'all' ? `All ${all.length}` : label}
            on={filter === f}
            onPress={() => setFilter(f)}
          />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        key={grid ? 'g' : 'l'}
        data={shown}
        keyExtractor={(b) => b.id}
        numColumns={grid ? 3 : 1}
        columnWrapperStyle={grid ? { gap: 14 } : undefined}
        contentContainerStyle={{ padding: space.xxl, gap: grid ? 18 : 4, paddingBottom: 120 }}
        ListHeaderComponent={header}
        ListHeaderComponentStyle={{ marginBottom: space.sm }}
        ListEmptyComponent={
          <Text style={[type.caption, { textAlign: 'center', marginTop: 40 }]}>
            Nothing here yet.
          </Text>
        }
        renderItem={({ item: b }) =>
          grid ? (
            <Pressable
              style={{ width: colW, gap: 6 }}
              onPress={() => openBook(b)}
              onLongPress={() => setMenu(b)}>
              <View style={b.status !== 'ready' && { opacity: 0.55 }}>
                <Cover
                  uri={b.cover}
                  id={b.id}
                  title={b.title}
                  author={b.author ?? (b.kind === 'paper' ? 'Paper' : undefined)}
                  w={colW}
                  h={colW * 1.28}
                  fs={13}
                />
              </View>
              <Text numberOfLines={2} style={styles.gridTitle}>
                {b.title}
              </Text>
              <Text style={type.caption}>{statusLabel(b)}</Text>
            </Pressable>
          ) : (
            <Pressable
              style={styles.listRow}
              onPress={() => openBook(b)}
              onLongPress={() => setMenu(b)}>
              <Cover uri={b.cover} id={b.id} title={b.title} w={44} h={60} fs={8} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text numberOfLines={1} style={styles.gridTitle}>
                  {b.title}
                </Text>
                <Text style={type.caption}>
                  {b.kind === 'paper' ? 'Paper' : 'Book'} · {b.pages} pages · {statusLabel(b)}
                </Text>
              </View>
              <IconButton name="more" label="More" onPress={() => setMenu(b)} />
            </Pressable>
          )
        }
      />
      <BookMenu
        key={menu?.id ?? 'none'}
        book={menu}
        onClose={() => setMenu(null)}
        onReprocess={reprocess}
      />
    </SafeAreaView>
  );
}

/** Spines on a wooden shelf; the most recent one leans out. */
function Shelf({ books: list }: { books: Book[] }) {
  return (
    <View style={styles.shelf}>
      {list.map((b, i) => {
        const h = 140 + ((b.title.length * 7) % 26);
        const w = 32 + ((b.title.length * 5) % 14);
        return (
          <Pressable
            key={b.id}
            accessibilityLabel={b.title}
            onPress={() => openBook(b)}
            style={({ pressed }) => [
              styles.spine,
              { height: h, width: w, backgroundColor: coverColor(b.id) },
              i === 0 && { transform: [{ translateY: -14 }, { rotate: '-4deg' }] },
              pressed && { transform: [{ translateY: -22 }] },
            ]}>
            <Text numberOfLines={1} style={[styles.spineText, { width: h - 20 }]}>
              {b.title}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function BookMenu({
  book,
  onClose,
  onReprocess,
}: {
  book: Book | null;
  onClose: () => void;
  onReprocess: (b: Book) => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [name, setName] = useState(book?.title ?? '');
  if (!book) return null;
  const rename = () => {
    const t = name.trim();
    if (t && t !== book.title) books.update(book.id, { title: t });
  };
  const close = () => {
    setConfirm(false);
    onClose();
  };
  const item = (icon: IconName, label: string, fn: () => void, danger = false) => (
    <Pressable
      style={styles.menuItem}
      onPress={() => {
        fn();
        if (!(danger && !confirm)) close();
      }}>
      <Icon name={icon} color={danger ? colors.accent : colors.ink} />
      <Text style={[type.body, danger && { color: colors.accent, fontFamily: fonts.uiBold }]}>
        {label}
      </Text>
    </Pressable>
  );
  return (
    <Sheet visible onClose={close}>
      <TextInput
        value={name}
        onChangeText={setName}
        onBlur={rename}
        onSubmitEditing={rename}
        returnKeyType="done"
        accessibilityLabel="Book title (tap to rename)"
        style={[type.heading, styles.rename]}
      />
      <View>
        {item(
          book.kind === 'book' ? 'page' : 'reflow',
          book.kind === 'book' ? 'Treat as paper (original pages)' : 'Treat as book (Reflow)',
          () => setKind(book.id, book.kind === 'book' ? 'paper' : 'book')
        )}
        {item('check', book.finishedAt ? 'Mark as not finished' : 'Mark as finished', () =>
          books.update(book.id, { finishedAt: book.finishedAt ? null : Date.now() })
        )}
        {book.status === 'error' && item('reflow', 'Try reading again', () => onReprocess(book))}
        {item(
          'trash',
          confirm ? 'Tap again to remove from phone' : 'Remove from library',
          () => (confirm ? removeBook(book.id) : setConfirm(true)),
          true
        )}
      </View>
    </Sheet>
  );
}

function EmptyLibrary({ onAdd }: { onAdd: () => void }) {
  const opt = (icon: IconName, t: string, s: string, onPress?: () => void) => (
    <Pressable style={styles.opt} onPress={onPress}>
      <View style={styles.optIcon}>
        <Icon name={icon} color={colors.accent} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.body, { fontFamily: fonts.uiHeavy }]}>{t}</Text>
        <Text style={type.caption}>{s}</Text>
      </View>
      <Icon name="right" size={18} color={colors.muted} />
    </Pressable>
  );
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: space.xxl, paddingBottom: 120 }}>
        <Text style={type.title}>Library</Text>
        <Animated.View
          style={{ alignItems: 'center', gap: 8, marginTop: 10, paddingHorizontal: 8 }}>
          <SleepingCat />
          <Text style={[type.title, { fontSize: 24 }]}>Your shelf is empty</Text>
          <Text style={[type.body, { color: colors.muted, textAlign: 'center', lineHeight: 22 }]}>
            Add your first PDF and the cat will wake up. Everything stays on your phone.
          </Text>
        </Animated.View>
        <View style={{ gap: 10, marginTop: 28 }}>
          {opt('copy', 'Choose PDFs from your phone', 'Downloads, WhatsApp, any folder', onAdd)}
          {opt('share', 'Open from Google Drive', 'Through the Android file picker', onAdd)}
        </View>
        <Button title="Add PDFs" icon="plus" onPress={onAdd} style={{ marginTop: 24 }} />
      </ScrollView>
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
  shelf: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    height: 176,
    borderBottomWidth: 10,
    borderBottomColor: colors.shelf,
    paddingHorizontal: 8,
  },
  spine: {
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  spineText: {
    transform: [{ rotate: '-90deg' }],
    fontFamily: fonts.display,
    fontSize: 12,
    color: colors.card,
    textAlign: 'center',
  },
  gridTitle: { fontFamily: fonts.uiBold, fontSize: 13, color: colors.ink },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
  rename: { borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 6 },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  opt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
  },
  optIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
