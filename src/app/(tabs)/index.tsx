import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Bar, Button, Cover } from '@/components/ui';
import { books, highlights, sessions, useQuery, useSettings } from '@/data';
import { SceneView } from '@/features/home/SceneView';
import { openBook, useImporter } from '@/features/library/importer';
import { requestJump } from '@/features/reader/jump';
import { colors, fonts, type } from '@/theme';

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const settings = useSettings();
  const current = useQuery(books.current, ['books']);
  const reading = useQuery(books.reading, ['books']);
  const later = useQuery(highlights.later, ['highlights']);
  const today = useQuery(sessions.todayMinutes, ['sessions']);
  const streak = useQuery(sessions.streak, ['sessions']);
  const { pickAndImport, resumePending } = useImporter();
  useEffect(() => {
    // Give the PDF engine a moment to mount, then finish any interrupted imports.
    const t = setTimeout(() => resumePending().catch(() => {}), 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const sceneH = Math.round((width * 290) / 390);
  const rise = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.spring(rise, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
  }, [rise]);

  const others = reading.filter((b) => b.id !== current?.id).slice(0, 4);
  const goal = settings.dailyGoalMinutes;

  return (
    <ScrollView style={styles.safe} contentContainerStyle={{ paddingBottom: 120 }}>
      <SceneView id={settings.homeScene} style={{ width, height: sceneH + insets.top }} />
      <View style={[styles.topRow, { top: insets.top + 14 }]}>
        <Text style={styles.pill}>{greeting()}</Text>
        {streak > 0 && (
          <View style={[styles.pillRow]}>
            <Icon name="flame" size={16} color={colors.accent} strokeWidth={2} />
            <Text style={styles.pillText}>{streak}</Text>
          </View>
        )}
      </View>

      <Animated.View
        style={[
          styles.body,
          {
            marginTop: -36,
            opacity: rise,
            transform: [
              { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
            ],
          },
        ]}>
        {current ? (
          <Pressable
            style={({ pressed }) => [styles.continue, pressed && { transform: [{ scale: 0.98 }] }]}
            onPress={() => openBook(current)}>
            <Cover
              uri={current.cover}
              id={current.id}
              title={current.title}
              author={current.author}
              w={74}
              h={106}
              fs={13}
            />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={type.eyebrow}>Continue reading</Text>
              <Text style={styles.contTitle} numberOfLines={2}>
                {current.title}
              </Text>
              <Bar pct={current.progress * 100} h={5} />
              <Text style={type.caption}>{Math.round(current.progress * 100)}% read</Text>
            </View>
            <View style={styles.go}>
              <Icon name="right" color={colors.onAccent} strokeWidth={2.2} />
            </View>
          </Pressable>
        ) : (
          <View style={[styles.continue, { flexDirection: 'column', alignItems: 'stretch' }]}>
            <Text style={styles.contTitle}>Pick up a book</Text>
            <Text style={type.caption}>
              Add a PDF and it lands on your shelf. Everything stays on your phone.
            </Text>
            <Button title="Add PDFs" icon="plus" onPress={() => pickAndImport()} />
          </View>
        )}

        {others.length > 0 && (
          <View style={{ gap: 10 }}>
            <View style={styles.sectionHead}>
              <Text style={styles.h2}>Also reading</Text>
              <Pressable onPress={() => router.navigate('/library')} hitSlop={10}>
                <Text style={styles.link}>Library</Text>
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 14 }}>
              {others.map((b) => (
                <Pressable key={b.id} style={{ width: 72, gap: 6 }} onPress={() => openBook(b)}>
                  <Cover uri={b.cover} id={b.id} title={b.title} w={72} h={104} fs={11} />
                  <Bar pct={b.progress * 100} h={3} />
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {later.length > 0 && (
          <Pressable
            style={styles.later}
            onPress={() => {
              const h = later[0];
              requestJump(h.bookId, { node: h.node, page: h.page ?? undefined });
              openBook({ id: h.bookId, status: 'ready' });
            }}
            onLongPress={() => router.navigate('/notes')}>
            <Icon name="mark" size={20} color={colors.accent} />
            <Text style={styles.laterText} numberOfLines={2}>
              “{later[0].text}”
            </Text>
            <Text style={styles.laterCount}>{later.length} saved</Text>
          </Pressable>
        )}

        <Pressable style={styles.goal} onPress={() => router.push('/stats')}>
          <Text style={styles.goalText}>
            Today {today} of {goal} min
          </Text>
          <Bar pct={(today / Math.max(1, goal)) * 100} h={5} style={{ flex: 1 }} />
          <Icon name="chart" size={18} color={colors.muted} />
        </Pressable>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  topRow: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pill: {
    fontFamily: fonts.display,
    fontSize: 17,
    color: colors.ink,
    backgroundColor: 'rgba(251,248,242,0.9)',
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(251,248,242,0.9)',
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  pillText: { fontFamily: fonts.uiHeavy, fontSize: 12, color: colors.ink },
  body: { paddingHorizontal: 20, gap: 18 },
  continue: {
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 16,
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
    shadowColor: colors.ink,
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  contTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.ink },
  go: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  h2: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  link: { fontFamily: fonts.uiHeavy, fontSize: 13, color: colors.accent },
  later: {
    backgroundColor: colors.soft,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  laterText: { flex: 1, fontFamily: fonts.book, fontSize: 14, lineHeight: 20, color: colors.ink },
  laterCount: { fontFamily: fonts.uiHeavy, fontSize: 12, color: colors.muted },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  goalText: { fontFamily: fonts.uiHeavy, fontSize: 13, color: colors.ink },
});
