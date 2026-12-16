import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import { colors, fonts } from '@/theme';

const AText = Animated.createAnimatedComponent(SvgText);
const AG = Animated.createAnimatedComponent(G);

/** Empty-library illustration: a cat asleep on the shelf, breathing, with drifting z's. */
export function SleepingCat({ width = 300 }: { width?: number }) {
  const breath = useState(() => new Animated.Value(0))[0];
  const z = [
    useState(() => new Animated.Value(0))[0],
    useState(() => new Animated.Value(0))[0],
    useState(() => new Animated.Value(0))[0],
  ];
  useEffect(() => {
    const b = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
        Animated.timing(breath, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
      ])
    );
    const zs = z.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 1000),
          Animated.timing(v, {
            toValue: 1,
            duration: 3000,
            easing: Easing.out(Easing.quad),
            useNativeDriver: false,
          }),
          Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: false }),
        ])
      )
    );
    b.start();
    zs.forEach((a) => a.start());
    return () => {
      b.stop();
      zs.forEach((a) => a.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const ry = breath.interpolate({ inputRange: [0, 1], outputRange: [22, 23.5] });
  const cy = breath.interpolate({ inputRange: [0, 1], outputRange: [112, 110.5] });
  const zz = [
    { x: 92, y: 78, s: 18 },
    { x: 100, y: 66, s: 14 },
    { x: 106, y: 54, s: 11 },
  ];
  return (
    <Svg
      width={width}
      height={(width * 170) / 240}
      viewBox="0 0 240 170"
      accessibilityLabel="A cat asleep on an empty bookshelf">
      <Rect x={10} y={130} width={220} height={10} rx={3} fill={colors.shelf} />
      <AG>
        <AnimatedEllipse cx={120} cy={cy} rx={52} ry={ry} fill={colors.ink} />
      </AG>
      <Circle cx={76} cy={108} r={17} fill={colors.ink} />
      <Path d="M64 96l2-14 10 8zM80 92l8-12 3 13z" fill={colors.ink} />
      <Path
        d="M67 108q4 3 8 0M79 108q4 3 8 0"
        stroke="#E5AA5C"
        strokeWidth={1.8}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M168 118c18 4 22-12 8-16"
        fill="none"
        stroke={colors.ink}
        strokeWidth={7}
        strokeLinecap="round"
      />
      {zz.map((p, i) => (
        <AText
          key={i}
          x={z[i].interpolate({ inputRange: [0, 1], outputRange: [p.x, p.x + 14] })}
          y={z[i].interpolate({ inputRange: [0, 1], outputRange: [p.y, p.y - 30] })}
          opacity={z[i].interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 0] })}
          fontFamily={fonts.displayRegular}
          fontSize={p.s}
          fill={colors.muted}>
          z
        </AText>
      ))}
    </Svg>
  );
}
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
