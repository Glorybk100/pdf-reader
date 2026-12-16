import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, radius, space, type } from '@/theme';

import { Icon, type IconName } from './Icon';

const COVER_COLORS = ['#A9552F', '#4F6E54', '#94601C', '#9A4F55', '#3E4A5C', '#6B5A8A', '#2F6B6B'];
export const coverColor = (id: string) =>
  COVER_COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COVER_COLORS.length];

/** Book cover: the PDF's first page when we have it, else a typographic cover from title + author. */
export function Cover({
  id,
  title,
  author,
  w,
  h,
  fs = 14,
  uri,
}: {
  id: string;
  title: string;
  author?: string | null;
  w: number;
  h: number;
  fs?: number;
  uri?: string | null;
}) {
  const [failed, setFailed] = useState(false);
  if (uri && !failed) {
    return (
      <View
        style={[
          styles.cover,
          { width: w, height: h, backgroundColor: '#fff', padding: 0, overflow: 'hidden' },
        ]}>
        <Image
          source={{ uri }}
          style={{ width: w, height: h }}
          resizeMode="cover"
          onError={() => setFailed(true)}
          accessibilityLabel={title}
        />
      </View>
    );
  }
  return (
    <View
      style={[
        styles.cover,
        { width: w, height: h, backgroundColor: coverColor(id), padding: Math.max(8, w / 10) },
      ]}>
      <Text
        numberOfLines={4}
        style={{ fontFamily: fonts.display, fontSize: fs, lineHeight: fs * 1.12, color: '#fff' }}>
        {title}
      </Text>
      {!!author && (
        <Text
          numberOfLines={1}
          style={{
            fontFamily: fonts.ui,
            fontSize: Math.max(9, fs - 5),
            color: 'rgba(255,255,255,0.85)',
          }}>
          {author}
        </Text>
      )}
    </View>
  );
}

export function Bar({
  pct,
  h = 6,
  style,
}: {
  pct: number;
  h?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ height: h, borderRadius: h, backgroundColor: colors.soft }, style]}>
      <View
        style={{
          width: `${Math.max(0, Math.min(100, pct))}%`,
          height: h,
          borderRadius: h,
          backgroundColor: colors.accent,
        }}
      />
    </View>
  );
}

export function IconButton({
  name,
  label,
  onPress,
  color = colors.ink,
  size = 22,
  bg,
  style,
  filled,
}: {
  name: IconName;
  label: string;
  onPress?: () => void;
  color?: string;
  size?: number;
  bg?: string;
  style?: StyleProp<ViewStyle>;
  /** Filled state (e.g. bookmark on). Animates with a little bounce when it turns on. */
  filled?: boolean;
}) {
  const [pop] = useState(() => new Animated.Value(1));
  const prev = useRef(filled);
  useEffect(() => {
    if (filled && !prev.current)
      Animated.sequence([
        Animated.timing(pop, { toValue: 1.3, duration: 120, useNativeDriver: true }),
        Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver: true }),
      ]).start();
    prev.current = filled;
  }, [filled, pop]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={filled != null ? { selected: filled } : undefined}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.iconBtn,
        bg ? { backgroundColor: bg } : null,
        pressed && { opacity: 0.6, transform: [{ scale: 0.94 }] },
        style,
      ]}>
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        <Icon name={name} size={size} color={color} fill={filled ? color : 'none'} />
      </Animated.View>
    </Pressable>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  style,
  icon,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'outline' | 'soft';
  style?: StyleProp<ViewStyle>;
  icon?: IconName;
}) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        primary && { backgroundColor: colors.accent },
        variant === 'outline' && { borderWidth: 1, borderColor: colors.line },
        variant === 'soft' && { backgroundColor: colors.soft },
        pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
        style,
      ]}>
      {icon && <Icon name={icon} size={18} color={primary ? colors.onAccent : colors.ink} />}
      <Text style={[styles.btnText, { color: primary ? colors.onAccent : colors.ink }]}>
        {title}
      </Text>
    </Pressable>
  );
}

export function Chip({
  label,
  on,
  onPress,
}: {
  label: string;
  on?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, on && { backgroundColor: colors.accent, borderColor: colors.accent }]}>
      <Text style={[styles.chipText, on && { color: colors.onAccent }]}>{label}</Text>
    </Pressable>
  );
}

export function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ true: colors.accent, false: colors.line }}
      thumbColor="#fff"
    />
  );
}

export function Row({
  title,
  sub,
  right,
  onPress,
}: {
  title: string;
  sub?: string;
  right?: ReactNode;
  onPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={styles.row}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.body, { fontFamily: fonts.uiBold }]}>{title}</Text>
        {!!sub && <Text style={type.caption}>{sub}</Text>}
      </View>
      {right}
    </Pressable>
  );
}

/** Horizontal slider (no extra dependency). Value in [min, max], snapped to step. */
export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  const [w, setW] = useState(1);
  const pct = (value - min) / (max - min);
  const set = (x: number) => {
    const raw = min + Math.max(0, Math.min(1, x / w)) * (max - min);
    const v = Math.round(raw / step) * step;
    if (v !== value) onChange(Number(v.toFixed(2)));
  };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => setRef.current(e.nativeEvent.locationX),
      onPanResponderMove: (e) => setRef.current(e.nativeEvent.locationX),
    })
  ).current;
  const setRef = useRef(set);
  setRef.current = set;
  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={styles.sliderHit}
      accessibilityRole="adjustable"
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) =>
        onChange(
          Math.max(
            min,
            Math.min(max, value + (e.nativeEvent.actionName === 'increment' ? step : -step))
          )
        )
      }
      {...pan.panHandlers}>
      <View
        pointerEvents="none"
        style={{ height: 4, borderRadius: 4, backgroundColor: colors.soft }}>
        <View
          style={{
            width: `${pct * 100}%`,
            height: 4,
            borderRadius: 4,
            backgroundColor: colors.accent,
          }}
        />
      </View>
      <View pointerEvents="none" style={[styles.thumb, { left: pct * w - 9 }]} />
    </View>
  );
}

/** Bottom sheet with a dim backdrop, slides up. */
export function Sheet({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, space.lg) + space.sm }]}>
        <View style={styles.grabber} />
        {children}
      </View>
    </Modal>
  );
}

// ---------- toast ----------
type ToastMsg = { text: string; action?: { label: string; onPress: () => void }; ms?: number };
let pushToast: (m: ToastMsg) => void = () => {};
export const toast = (m: ToastMsg | string) => pushToast(typeof m === 'string' ? { text: m } : m);

export function ToastHost() {
  const [msg, setMsg] = useState<ToastMsg | null>(null);
  const y = useState(() => new Animated.Value(0))[0];
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    pushToast = (m) => {
      if (timer.current) clearTimeout(timer.current);
      setMsg(m);
      Animated.timing(y, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.back(1.4)),
        useNativeDriver: true,
      }).start();
      timer.current = setTimeout(hide, m.ms ?? 4500);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const hide = () =>
    Animated.timing(y, { toValue: 0, duration: 200, useNativeDriver: true }).start(() =>
      setMsg(null)
    );
  if (!msg) return null;
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.toastWrap,
        {
          bottom: insets.bottom + 92,
          opacity: y,
          transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
        },
      ]}>
      <View style={styles.toast}>
        <Text style={styles.toastText}>{msg.text}</Text>
        {msg.action && (
          <Pressable
            onPress={() => {
              msg.action!.onPress();
              hide();
            }}
            hitSlop={10}>
            <Text style={styles.toastAction}>{msg.action.label}</Text>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: {
    borderRadius: 6,
    justifyContent: 'space-between',
    shadowColor: '#2E2925',
    shadowOpacity: 0.18,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  iconBtn: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btn: {
    flexDirection: 'row',
    gap: 8,
    borderRadius: radius.pill,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontFamily: fonts.uiHeavy, fontSize: 14 },
  chip: {
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chipText: { fontFamily: fonts.uiHeavy, fontSize: 13, color: colors.ink },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    minHeight: 52,
  },
  sliderHit: { flex: 1, height: 32, justifyContent: 'center' },
  thumb: {
    position: 'absolute',
    top: 7,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.accent,
    borderWidth: 3,
    borderColor: colors.card,
  },
  scrim: { flex: 1, backgroundColor: colors.scrim },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: space.xxl,
    paddingTop: space.md,
    gap: space.lg,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 4,
    backgroundColor: colors.line,
  },
  toastWrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: colors.ink,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    maxWidth: 420,
  },
  toastText: { flex: 1, fontFamily: fonts.ui, fontSize: 14, color: colors.paper },
  toastAction: { fontFamily: fonts.uiHeavy, fontSize: 14, color: '#E8A07D' },
});
