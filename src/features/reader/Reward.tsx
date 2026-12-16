import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { sessions } from '@/data';
import { colors, fonts } from '@/theme';

export type RewardKind = 'chapter' | 'book';

const SPARKS = Array.from({ length: 10 }, (_, i) => ({
  a: (i / 10) * Math.PI * 2,
  c: ['#E5AA5C', '#97BC9C', '#DE9EA0', '#8FB0D9', '#A9552F'][i % 5],
}));

/** Little reward card: pops in, sparkles burst, fades away. */
export function Reward({
  kind,
  title,
  onDone,
}: {
  kind: RewardKind;
  title: string;
  onDone: () => void;
}) {
  const t = useState(() => new Animated.Value(0))[0];
  const burst = useState(() => new Animated.Value(0))[0];
  const today = sessions.todayMinutes();
  const streak = sessions.streak();
  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(t, { toValue: 1, useNativeDriver: true, friction: 6 }),
        Animated.timing(burst, {
          toValue: 1,
          duration: 900,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(kind === 'book' ? 3200 : 1800),
      Animated.timing(t, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start(onDone);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
      {SPARKS.map((s, i) => (
        <Animated.View
          key={i}
          style={[
            styles.spark,
            {
              backgroundColor: s.c,
              opacity: burst.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
              transform: [
                {
                  translateX: burst.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, Math.cos(s.a) * 130],
                  }),
                },
                {
                  translateY: burst.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, Math.sin(s.a) * 130],
                  }),
                },
                {
                  rotate: burst.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', `${180 + i * 30}deg`],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
      <Animated.View
        style={[
          styles.card,
          {
            opacity: t,
            transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
          },
        ]}>
        <Svg
          width={44}
          height={44}
          viewBox="0 0 24 24"
          fill="none"
          stroke={colors.accent}
          strokeWidth={1.7}
          strokeLinecap="round"
          strokeLinejoin="round">
          {kind === 'book' ? (
            <Path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" />
          ) : (
            <Path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M9 9l2 2 4-4" />
          )}
        </Svg>
        <Text style={styles.title}>
          {kind === 'book' ? 'You finished it!' : 'Chapter finished'}
        </Text>
        <Text style={styles.sub}>
          {kind === 'book'
            ? title
            : `${today} min today${streak > 1 ? ` · ${streak} day streak` : ''}`}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 24,
    paddingVertical: 22,
    paddingHorizontal: 28,
    alignItems: 'center',
    gap: 6,
    elevation: 12,
    shadowColor: colors.ink,
    shadowOpacity: 0.2,
    shadowRadius: 16,
  },
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.ink },
  sub: { fontFamily: fonts.ui, fontSize: 13, color: colors.muted, textAlign: 'center' },
  spark: { position: 'absolute', width: 10, height: 6, borderRadius: 2 },
});
