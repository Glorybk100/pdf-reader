import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Row, Slider, Toggle, toast } from '@/components/ui';
import {
  books,
  exportBackup,
  restoreBackup,
  setSetting,
  useQuery,
  useSettings,
  words,
} from '@/data';
import { SceneView } from '@/features/home/SceneView';
import { SCENE_IDS, SCENES } from '@/features/home/scenes';
import { shareNotes } from '@/features/notes/exportNotes';
import { colors, fonts, space, type } from '@/theme';

export default function SettingsScreen() {
  const s = useSettings();
  const all = useQuery(books.all, ['books']);
  const wordCount = useQuery(() => words.all().length, ['words']);
  const mb = all.reduce((a, b) => a + (b.sizeBytes ?? 0), 0) / 1048576;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: space.xxl, gap: space.xl, paddingBottom: 120 }}>
        <Text style={type.title}>Settings</Text>

        <Section title="Home scene">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10 }}>
            {SCENE_IDS.map((id) => (
              <Pressable
                key={id}
                onPress={() => setSetting('homeScene', id)}
                style={[styles.scene, s.homeScene === id && styles.sceneOn]}>
                <SceneView id={id} style={{ width: 120, height: 90 }} />
                <Text style={[styles.sceneName, s.homeScene === id && { color: colors.accent }]}>
                  {SCENES[id].name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </Section>

        <Section title="Reading">
          <View style={styles.line}>
            <Text style={styles.label}>Text size {s.fontSize}</Text>
            <Slider
              value={s.fontSize}
              min={14}
              max={28}
              onChange={(v) => setSetting('fontSize', v)}
            />
          </View>
          <Row
            title="Keep screen on"
            sub="While a book is open"
            right={<Toggle value={s.keepAwake} onChange={(v) => setSetting('keepAwake', v)} />}
          />
          <Row
            title="Tap edges to turn"
            sub="Tap the left or right side to move a screen"
            right={<Toggle value={s.tapToTurn} onChange={(v) => setSetting('tapToTurn', v)} />}
          />
          <Row
            title="Justify text"
            right={<Toggle value={s.justify} onChange={(v) => setSetting('justify', v)} />}
          />
          <View style={styles.line}>
            <Text style={styles.label}>Daily goal {s.dailyGoalMinutes} min</Text>
            <Slider
              value={s.dailyGoalMinutes}
              min={5}
              max={120}
              step={5}
              onChange={(v) => setSetting('dailyGoalMinutes', v)}
            />
          </View>
        </Section>

        <Section title="Dictionary">
          <Row
            title="Pronunciation online"
            sub="Offline dictionary always works. When on, also fetches pronunciations and rare words from a free online dictionary."
            right={
              <Toggle
                value={s.dictionaryOnline}
                onChange={(v) => setSetting('dictionaryOnline', v)}
              />
            }
          />
          <Row
            title="Word list"
            sub={`${wordCount} saved words`}
            onPress={() => router.push('/words')}
            right={<Icon name="right" size={18} color={colors.muted} />}
          />
        </Section>

        <Section title="Your reading">
          <Row
            title="Reading stats"
            sub="Minutes, streaks, finished books"
            onPress={() => router.push('/stats')}
            right={<Icon name="right" size={18} color={colors.muted} />}
          />
          <Row
            title="Export all notes"
            sub="Markdown file, share anywhere"
            onPress={() => shareNotes().catch((e) => toast(String(e)))}
            right={<Icon name="share" size={18} color={colors.muted} />}
          />
        </Section>

        <Section title="Backup">
          <Row
            title="Back up reading data"
            sub="Highlights, notes, bookmarks, words, stats, settings (not the PDFs)"
            onPress={() => exportBackup().catch((e) => toast(String(e?.message ?? e)))}
            right={<Icon name="share" size={18} color={colors.muted} />}
          />
          <Row
            title="Restore from backup"
            sub="Re-import your PDFs first, then restore"
            onPress={() =>
              restoreBackup()
                .then((m) => m && toast(m))
                .catch((e) => toast(String(e?.message ?? e)))
            }
            right={<Icon name="right" size={18} color={colors.muted} />}
          />
        </Section>

        <Section title="Storage">
          <Row
            title={`${all.length} PDFs on this phone`}
            sub={`${mb.toFixed(1)} MB · nothing leaves your device`}
          />
        </Section>

        <Text style={[type.caption, { textAlign: 'center' }]}>Reader v1 · made for Glory</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={type.eyebrow}>{title}</Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  label: { fontFamily: fonts.uiBold, fontSize: 14, color: colors.ink, width: 130 },
  scene: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    marginVertical: 10,
    backgroundColor: colors.paper,
  },
  sceneOn: { borderColor: colors.accent },
  sceneName: {
    fontFamily: fonts.uiBold,
    fontSize: 12,
    color: colors.ink,
    textAlign: 'center',
    paddingVertical: 6,
  },
});
