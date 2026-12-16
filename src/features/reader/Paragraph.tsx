import { memo, useMemo } from 'react';
import { Text, View, type GestureResponderEvent } from 'react-native';

import type { ReflowNode } from '@/features/reflow';
import { colors, fonts } from '@/theme';

import { paint, tokenize, type Range } from './segments';

export type TextStyleOpts = {
  fontSize: number;
  lineHeight: number;
  justify: boolean;
  ink: string;
  muted: string;
  line: string;
  family: string;
};

type Props = {
  node: ReflowNode;
  index: number;
  ranges: Range[];
  sel: { start: number; end: number } | null;
  opts: TextStyleOpts;
  onWordLongPress: (node: number, start: number, end: number) => void;
  onWordPress: (
    node: number,
    start: number,
    end: number,
    hid: string | undefined,
    e: GestureResponderEvent
  ) => void;
  onBackgroundPress: (e?: GestureResponderEvent) => void;
};

/**
 * One reflowed block. Words are nested <Text> so a long-press knows its exact char offsets
 * (that is how highlights and the dictionary find what you touched).
 */
export const Paragraph = memo(function Paragraph({
  node,
  index,
  ranges,
  sel,
  opts,
  onWordLongPress,
  onWordPress,
  onBackgroundPress,
}: Props) {
  const text = node.kind === 'figure' ? '' : node.text;
  const tokens = useMemo(() => tokenize(text), [text]);
  const painted = useMemo(() => paint(tokens, ranges, sel), [tokens, ranges, sel]);

  if (node.kind === 'figure') {
    return (
      <View
        style={{
          marginVertical: 12,
          padding: 14,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: opts.line,
          borderStyle: 'dashed',
        }}>
        <Text
          style={{ fontFamily: fonts.ui, fontSize: 13, color: opts.muted, textAlign: 'center' }}>
          {node.label} · page {node.page} (switch to Original to see it)
        </Text>
      </View>
    );
  }
  const heading = node.kind === 'heading';
  const fs = heading
    ? node.level === 1
      ? opts.fontSize * 1.45
      : opts.fontSize * 1.18
    : opts.fontSize;
  return (
    <Text
      onPress={onBackgroundPress}
      style={{
        fontFamily: heading ? fonts.display : opts.family,
        fontSize: fs,
        lineHeight: fs * (heading ? 1.25 : opts.lineHeight),
        color: opts.ink,
        textAlign: !heading && opts.justify ? 'justify' : 'left',
        marginTop: heading ? fs * 1.2 : 0,
        marginBottom: heading ? fs * 0.6 : opts.fontSize * 0.9,
      }}
      accessibilityRole={heading ? 'header' : 'text'}>
      {painted.map((t) =>
        t.word ? (
          <Text
            key={t.start}
            suppressHighlighting
            onLongPress={() => onWordLongPress(index, t.start, t.end)}
            onPress={(e) => onWordPress(index, t.start, t.end, t.hid, e)}
            style={
              t.selected
                ? { backgroundColor: 'rgba(169,85,47,0.28)' }
                : t.color
                  ? {
                      backgroundColor: t.color,
                      textDecorationLine: t.note ? 'underline' : 'none',
                      textDecorationColor: colors.accent,
                    }
                  : undefined
            }>
            {t.text}
          </Text>
        ) : (
          <Text
            key={t.start}
            style={
              t.selected
                ? { backgroundColor: 'rgba(169,85,47,0.28)' }
                : t.color
                  ? { backgroundColor: t.color }
                  : undefined
            }>
            {t.text}
          </Text>
        )
      )}
    </Text>
  );
});
