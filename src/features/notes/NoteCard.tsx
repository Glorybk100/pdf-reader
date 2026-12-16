import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Highlight } from '@/data';
import { colors, fonts } from '@/theme';

export function NoteCard({
  h,
  title,
  onPress,
  onLongPress,
}: {
  h: Highlight;
  title?: string;
  onPress?: () => void;
  onLongPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
      <View style={styles.head}>
        <Text style={styles.meta} numberOfLines={1}>
          {title ? `${title} · ` : ''}p. {h.page ?? '?'}
        </Text>
        {!!h.later && <Text style={styles.tag}>Read later</Text>}
      </View>
      <Text style={styles.quote}>
        <Text style={{ backgroundColor: colors.highlight[h.color] ?? colors.highlight.amber }}>
          {h.text}
        </Text>
      </Text>
      {!!h.note && <Text style={styles.note}>{h.note}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 20, padding: 16, gap: 8 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  meta: { flex: 1, fontFamily: fonts.uiHeavy, fontSize: 12, color: colors.muted },
  tag: {
    fontFamily: fonts.uiHeavy,
    fontSize: 11,
    color: colors.accent,
    backgroundColor: colors.soft,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  quote: { fontFamily: fonts.book, fontSize: 16, lineHeight: 24, color: colors.ink },
  note: { fontFamily: fonts.ui, fontSize: 14, lineHeight: 21, color: colors.muted },
});
