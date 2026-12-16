import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { G, Line, Path, Text as SvgText } from 'react-native-svg';

import { Chip, IconButton } from '@/components/ui';
import { sessions, useQuery, useSettings } from '@/data';
import { colors, fonts, space, type } from '@/theme';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Reading stats: minutes per day (single series bar chart), streak, totals. */
export default function StatsScreen() {
  const [range, setRange] = useState<7 | 30>(7);
  const data = useQuery(() => sessions.minutesByDay(range), ['sessions'], [range]);
  const streak = useQuery(sessions.streak, ['sessions']);
  const totals = useQuery(sessions.totals, ['sessions', 'books']);
  const goal = useSettings().dailyGoalMinutes;
  const W = 340;
  const H = 180;
  const max = Math.max(goal, ...data.map((d) => d.minutes), 10);
  const bw = (W - 8) / data.length;
  const barW = Math.max(4, bw - (range === 7 ? 14 : 3));
  const y = (m: number) => H - 24 - (m / max) * (H - 44);
  const best = data.reduce((a, d) => (d.minutes > a.minutes ? d : a), data[0]);
  const week = data.slice(-7).reduce((a, d) => a + d.minutes, 0);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <IconButton name="back" label="Back" onPress={() => router.back()} />
        <Text style={styles.title}>Reading stats</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: space.xxl, gap: space.xl }}>
        <View style={styles.tiles}>
          <Tile big={`${streak}`} label="day streak" />
          <Tile big={`${week}`} label="min this week" />
          <Tile big={`${totals.finished}`} label="books finished" />
        </View>
        <View style={styles.card}>
          <View
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.h2}>Minutes read</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Chip label="7 days" on={range === 7} onPress={() => setRange(7)} />
              <Chip label="30 days" on={range === 30} onPress={() => setRange(30)} />
            </View>
          </View>
          <Svg
            width="100%"
            height={H}
            viewBox={`0 0 ${W} ${H}`}
            accessibilityLabel={`Minutes read per day. ${data.map((d) => `${DAYS[new Date(d.day).getDay()]} ${d.minutes}`).join(', ')}`}>
            <Line
              x1={0}
              x2={W}
              y1={y(goal)}
              y2={y(goal)}
              stroke={colors.line}
              strokeWidth={1}
              strokeDasharray="4 4"
            />
            <SvgText
              x={W}
              y={y(goal) - 4}
              fontSize={10}
              fill={colors.muted}
              textAnchor="end"
              fontFamily={fonts.ui}>
              goal {goal}
            </SvgText>
            <Line x1={0} x2={W} y1={H - 24} y2={H - 24} stroke={colors.line} strokeWidth={1} />
            {data.map((d, i) => {
              const x = 4 + i * bw + (bw - barW) / 2;
              const top = y(d.minutes);
              const h = H - 24 - top;
              const r = Math.min(4, barW / 2, h);
              return (
                <G key={d.day}>
                  {d.minutes > 0 && (
                    <Path
                      d={`M${x} ${H - 24}V${top + r}q0 -${r} ${r} -${r}h${barW - 2 * r}q${r} 0 ${r} ${r}V${H - 24}z`}
                      fill={d.minutes >= goal ? colors.accent : '#D9A88D'}
                    />
                  )}
                  {(range === 7 || i % 5 === 0) && (
                    <SvgText
                      x={x + barW / 2}
                      y={H - 8}
                      fontSize={10}
                      fill={colors.muted}
                      textAnchor="middle"
                      fontFamily={fonts.ui}>
                      {range === 7 ? DAYS[new Date(d.day).getDay()] : new Date(d.day).getDate()}
                    </SvgText>
                  )}
                  {d === best && d.minutes > 0 && (
                    <SvgText
                      x={x + barW / 2}
                      y={top - 5}
                      fontSize={11}
                      fill={colors.ink}
                      textAnchor="middle"
                      fontFamily={fonts.uiBold}>
                      {d.minutes}
                    </SvgText>
                  )}
                </G>
              );
            })}
          </Svg>
          <Text style={type.caption}>Darker bars met your {goal}-minute goal.</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.h2}>All time</Text>
          <Text style={type.body}>
            {totals.hours} hours across {totals.sessions} sessions
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Tile({ big, label }: { big: string; label: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.big}>{big}</Text>
      <Text style={type.caption}>{label}</Text>
    </View>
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
  tiles: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, backgroundColor: colors.card, borderRadius: 18, padding: 14, gap: 2 },
  big: { fontFamily: fonts.display, fontSize: 30, color: colors.ink },
  card: { backgroundColor: colors.card, borderRadius: 20, padding: 16, gap: 12 },
  h2: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
});
