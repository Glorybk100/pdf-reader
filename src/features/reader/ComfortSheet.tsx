import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Row, Sheet, Slider, Toggle } from '@/components/ui';
import type { ReadMode, Settings } from '@/data';
import { colors, fonts, READER_THEMES, READING_FONTS } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  mode: ReadMode;
  canReflow: boolean;
  onMode: (m: ReadMode) => void;
  settings: Settings;
  onChange: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
};

/** "Reading comfort" sheet: mode switch, text size, spacing, margins. */
export function ComfortSheet({
  visible,
  onClose,
  mode,
  canReflow,
  onMode,
  settings,
  onChange,
}: Props) {
  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={styles.head}>
        <Text style={styles.title}>Reading comfort</Text>
        <Pressable onPress={onClose} hitSlop={10}>
          <Text style={styles.done}>Done</Text>
        </Pressable>
      </View>
      {canReflow && (
        <View style={styles.seg}>
          {(['reflow', 'original'] as ReadMode[]).map((m) => (
            <Pressable
              key={m}
              onPress={() => onMode(m)}
              style={[styles.segItem, mode === m && styles.segOn]}>
              <Text style={[styles.segText, mode === m && { color: colors.ink }]}>
                {m === 'reflow' ? 'Reflow' : 'Original page'}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.themes}>
        {Object.entries(READER_THEMES).map(([id, t]) => {
          const on = settings.theme === id;
          return (
            <Pressable
              key={id}
              onPress={() => onChange('theme', id)}
              style={{ alignItems: 'center', gap: 6 }}
              accessibilityLabel={`${t.name} theme`}>
              <View
                style={[
                  styles.theme,
                  { backgroundColor: t.bg },
                  on && { borderWidth: 3, borderColor: colors.accent },
                ]}>
                <Text style={{ fontFamily: fonts.book, fontSize: 18, color: t.ink }}>Aa</Text>
              </View>
              <Text style={[styles.small, on && { color: colors.ink, fontFamily: fonts.uiHeavy }]}>
                {t.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {mode === 'reflow' ? (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}>
            {Object.entries(READING_FONTS).map(([id, f]) => {
              const on = settings.readingFont === id;
              return (
                <Pressable
                  key={id}
                  onPress={() => onChange('readingFont', id)}
                  style={[
                    styles.font,
                    on && {
                      backgroundColor: colors.soft,
                      borderColor: colors.accent,
                      borderWidth: 2,
                    },
                  ]}>
                  <Text style={{ fontFamily: f.family, fontSize: 20, color: colors.ink }}>Aa</Text>
                  <Text
                    style={[styles.small, on && { color: colors.ink, fontFamily: fonts.uiHeavy }]}>
                    {f.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <View style={styles.line}>
            <Text style={{ fontFamily: fonts.book, fontSize: 14, color: colors.ink }}>A</Text>
            <Slider
              value={settings.fontSize}
              min={14}
              max={28}
              onChange={(v) => onChange('fontSize', v)}
            />
            <Text style={{ fontFamily: fonts.book, fontSize: 24, color: colors.ink }}>A</Text>
          </View>
          <View style={styles.line}>
            <Text style={styles.label}>Line spacing</Text>
            <Slider
              value={settings.lineHeight}
              min={1.3}
              max={2.1}
              step={0.05}
              onChange={(v) => onChange('lineHeight', v)}
            />
          </View>
          <View style={styles.line}>
            <Text style={styles.label}>Margins</Text>
            <Slider
              value={settings.margin}
              min={12}
              max={48}
              step={2}
              onChange={(v) => onChange('margin', v)}
            />
          </View>
          <Row
            title="Justify text"
            sub="Even right edge"
            right={<Toggle value={settings.justify} onChange={(v) => onChange('justify', v)} />}
          />
          <Text
            style={[
              styles.preview,
              { fontSize: settings.fontSize, lineHeight: settings.fontSize * settings.lineHeight },
            ]}>
            The quick brown fox reads by the window while the rain keeps time.
          </Text>
        </>
      ) : (
        <>
          <Row
            title="Crop margins"
            sub="Trim the white edges so text is bigger"
            right={
              <Toggle value={settings.cropMargins} onChange={(v) => onChange('cropMargins', v)} />
            }
          />
          <Text style={styles.hint}>
            Pinch to zoom the page. Text size and spacing apply in Reflow.
          </Text>
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: fonts.display, fontSize: 21, color: colors.ink },
  done: { fontFamily: fonts.uiHeavy, fontSize: 14, color: colors.accent, padding: 8 },
  seg: { flexDirection: 'row', backgroundColor: colors.paper, borderRadius: 999, padding: 3 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 999 },
  segOn: {
    backgroundColor: colors.card,
    elevation: 2,
    shadowColor: colors.ink,
    shadowOpacity: 0.15,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  segText: { fontFamily: fonts.uiHeavy, fontSize: 13, color: colors.muted },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { fontFamily: fonts.uiHeavy, fontSize: 12, color: colors.muted, width: 86 },
  preview: { fontFamily: fonts.book, color: colors.ink },
  themes: { flexDirection: 'row', justifyContent: 'space-between' },
  theme: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  font: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
  },
  small: { fontFamily: fonts.ui, fontSize: 11, color: colors.muted },
  hint: { fontFamily: fonts.ui, fontSize: 14, color: colors.muted },
});
