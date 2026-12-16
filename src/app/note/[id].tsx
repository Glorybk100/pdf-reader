import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton, toast } from '@/components/ui';
import { books, highlights, type HighlightColor } from '@/data';
import { colors, fonts, space, type } from '@/theme';

const SWATCH: Record<HighlightColor, string> = {
  amber: '#E5AA5C',
  sage: '#97BC9C',
  rose: '#DE9EA0',
  sky: '#8FB0D9',
};

/** Note editor for one highlight. */
export default function NoteEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const h = highlights.get(id);
  const [note, setNote] = useState(h?.note ?? '');
  const [color, setColor] = useState<HighlightColor>(h?.color ?? 'amber');
  const [later, setLater] = useState(!!h?.later);
  if (!h) return null;
  const book = books.get(h.bookId);
  const save = () => {
    highlights.update(h.id, { note: note.trim() || null, color, later: later ? 1 : 0 });
    toast(note.trim() ? 'Note saved' : 'Saved');
    router.back();
  };
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <IconButton name="close" label="Cancel" onPress={() => router.back()} />
          <Text style={styles.title}>Note</Text>
          <Pressable onPress={save} hitSlop={10} style={{ padding: 10 }}>
            <Text style={styles.save}>Save</Text>
          </Pressable>
        </View>
        <View style={{ padding: space.xxl, gap: space.lg, flex: 1 }}>
          <Text style={type.eyebrow}>
            {book?.title} · p. {h.page ?? '?'}
          </Text>
          <Text style={styles.quote}>
            <Text style={{ backgroundColor: colors.highlight[color] }}>{h.text}</Text>
          </Text>
          <TextInput
            autoFocus
            multiline
            value={note}
            onChangeText={setNote}
            placeholder="What does this make you think of?"
            placeholderTextColor={colors.muted}
            style={styles.input}
            textAlignVertical="top"
          />
          <View style={styles.row}>
            {(Object.keys(SWATCH) as HighlightColor[]).map((c) => (
              <Pressable
                key={c}
                accessibilityLabel={c}
                onPress={() => setColor(c)}
                style={[
                  styles.swatch,
                  { backgroundColor: SWATCH[c] },
                  color === c && styles.swatchOn,
                ]}
              />
            ))}
            <View style={{ flex: 1 }} />
            <Pressable
              onPress={() => setLater((l) => !l)}
              style={[
                styles.later,
                later && { backgroundColor: colors.accent, borderColor: colors.accent },
              ]}>
              <Text style={[styles.laterText, later && { color: colors.onAccent }]}>
                Read later
              </Text>
            </Pressable>
          </View>
          <Pressable
            onPress={() => {
              highlights.remove(h.id);
              toast('Highlight removed');
              router.back();
            }}>
            <Text style={styles.delete}>Delete highlight</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
  save: { fontFamily: fonts.uiHeavy, fontSize: 15, color: colors.accent },
  quote: { fontFamily: fonts.book, fontSize: 18, lineHeight: 28, color: colors.ink },
  input: {
    flex: 1,
    minHeight: 160,
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    fontFamily: fonts.ui,
    fontSize: 16,
    lineHeight: 24,
    color: colors.ink,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  swatch: { width: 30, height: 30, borderRadius: 15 },
  swatchOn: { borderWidth: 3, borderColor: colors.card, elevation: 3 },
  later: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  laterText: { fontFamily: fonts.uiHeavy, fontSize: 13, color: colors.ink },
  delete: {
    fontFamily: fonts.uiBold,
    fontSize: 14,
    color: colors.accent,
    textAlign: 'center',
    padding: 8,
  },
});
