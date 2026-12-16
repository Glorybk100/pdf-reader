import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/theme';

import { Icon, type IconName } from './Icon';

const ICONS: Record<string, IconName> = {
  index: 'home',
  library: 'library',
  notes: 'note',
  settings: 'settings',
};

/** Bottom navigation matching the design: icon over label, terracotta when active. */
export function TabBar({ state, descriptors, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const { options } = descriptors[route.key];
        const label = options.title ?? route.name;
        const color = focused ? colors.accent : colors.muted;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            onPress={() => {
              if (!focused) navigateToTab(route.key);
            }}
            style={styles.item}>
            <Icon name={ICONS[route.name] ?? 'home'} color={color} />
            <Text style={[styles.label, { color, fontFamily: focused ? fonts.uiHeavy : fonts.ui }]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    paddingTop: 8,
  },
  item: { alignItems: 'center', gap: 3, minWidth: 64, minHeight: 44, paddingVertical: 4 },
  label: { fontSize: 11 },
});
