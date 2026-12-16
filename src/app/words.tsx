import * as Speech from 'expo-speech';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip, IconButton } from '@/components/ui';
import { useQuery, words, type Word } from '@/data';
import { colors, fonts, space } from '@/theme';

/** Saved words from the dictionary, with a simple "learned" flip-card review. */
export default function WordsScreen() {
  const all = useQuery(words.all, ['words']);
  const [f, setF] = useState<'new' | 'learned' | 'all'>('new');
  const [open, setOpen] = useState<string | null>(null);
  const shown = all.filter((w) => (f === 'all' ? true : f === 'learned' ? w.learned : !w.learned));
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <IconButton name="back" label="Back" onPress={() => router.back()} />
        <Text style={styles.title}>Word list</Text>
        <View style={{ width: 44 }} />
      </View>
      <FlatList
        data={shown}
        keyExtractor={(w) => w.id}
        contentContainerStyle={{ padding: space.xxl, gap: 10 }}
        ListHeaderComponent={
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            <Chip
              label={`Learning ${all.filter((w) => !w.learned).length}`}
              on={f === 'new'}
              onPress={() => setF('new')}
            />
            <Chip label="Learned" on={f === 'learned'} onPress={() => setF('learned')} />
            <Chip label="All" on={f === 'all'} onPress={() => setF('all')} />
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.empty}>
            Long-press a word while reading, tap Define, then “Save to word list”.
          </Text>
        }
        renderItem={({ item }) => (
          <WordCard
            w={item}
            open={open === item.id}
            onToggle={() => setOpen(open === item.id ? null : item.id)}
          />
        )}
      />
    </SafeAreaView>
  );
}

function WordCard({ w, open, onToggle }: { w: Word; open: boolean; onToggle: () => void }) {
  return (
    <Pressable onPress={onToggle} style={styles.card}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={styles.word}>{w.word}</Text>
        <IconButton
          name="speak"
          label="Pronounce"
          size={20}
          color={colors.accent}
          onPress={() => Speech.speak(w.word, { language: 'en' })}
        />
      </View>
      {open ? (
        <>
          {!!w.definition && <Text style={styles.def}>{w.definition}</Text>}
          {!!w.context && <Text style={styles.ctx}>“…{w.context.trim()}…”</Text>}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip
              label={w.learned ? 'Still learning' : 'I know this'}
              on={!w.learned}
              onPress={() => words.setLearned(w.id, !w.learned)}
            />
            <Chip label="Remove" onPress={() => words.remove(w.id)} />
          </View>
        </>
      ) : (
        <Text style={styles.hint}>Tap to reveal</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  card: { backgroundColor: colors.card, borderRadius: 20, padding: 16, gap: 8 },
  word: { flex: 1, fontFamily: fonts.display, fontSize: 22, color: colors.ink },
  def: { fontFamily: fonts.book, fontSize: 16, lineHeight: 24, color: colors.ink },
  ctx: { fontFamily: fonts.bookItalic, fontSize: 14, lineHeight: 21, color: colors.muted },
  hint: { fontFamily: fonts.ui, fontSize: 12, color: colors.muted },
  empty: {
    fontFamily: fonts.ui,
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 40,
    lineHeight: 21,
  },
});
